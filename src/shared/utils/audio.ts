import { AudioMode } from '../types/audio';
import { AudioMixer } from './audio-mixer';
import { WAVEncoder } from './wav-encoder';
import { AudioContextManager } from './audio-context-manager';
import { logger } from './logger';

export class AudioCaptureService {
  private micStream: MediaStream | null = null;
  private tabStream: MediaStream | null = null;
  private mixedStream: MediaStream | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private mixer: AudioMixer | null = null;

  async startRecording(mode: AudioMode, gainSettings?: { micGain: number; tabGain: number }): Promise<void> {
    this.chunks = [];
    this.mixer = new AudioMixer(gainSettings);

    try {
      if (mode === 'mic-only' || mode === 'mic+tab') {
        try {
          this.micStream = await navigator.mediaDevices.getUserMedia({ 
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            }
          });
        } catch (err: any) {
          logger.error('Failed to get microphone', err);
          const message = this.getMicrophoneErrorMessage(err);
          throw new Error(message);
        }
      }

      if (mode === 'tab-only' || mode === 'mic+tab') {
        try {
          this.tabStream = await (navigator.mediaDevices as any).getDisplayMedia({
            video: { displaySurface: 'browser' },
            audio: true,
            preferCurrentTab: true,
          });
          
          // Stop video tracks immediately - we only need audio
          const videoTracks = this.tabStream?.getVideoTracks();
          videoTracks?.forEach(track => track.stop());

          // Check if audio tracks are present
          const audioTracks = this.tabStream?.getAudioTracks();
          if (!audioTracks || audioTracks.length === 0) {
            throw new Error('No audio tracks in tab stream');
          }
        } catch (err: any) {
          logger.error('Failed to get tab audio', err);
          const message = this.getTabAudioErrorMessage(err);
          
          if (mode === 'tab-only') {
            throw new Error(message);
          } else {
            // For mic+tab mode, warn but continue with mic only
            logger.warn('Continuing with microphone only', { originalMode: mode });
          }
        }
      }

      this.mixedStream = await this.mixer.mixStreams(this.micStream, this.tabStream);
      
      // Use standard MediaRecorder - outputs webm/opus
      // We'll convert to WAV on stop
      this.mediaRecorder = new MediaRecorder(this.mixedStream);
      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          this.chunks.push(e.data);
        }
      };
      this.mediaRecorder.start();
      logger.info('Recording started', { mode });
    } catch (err) {
      this.resetAudio();
      throw err;
    }
  }

  stopRecording(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder) {
        resolve(new Blob([], { type: 'audio/wav' }));
        return;
      }

      // Set timeout for onstop callback
      const timeout = setTimeout(() => {
        logger.error('MediaRecorder onstop timeout');
        this.resetAudio();
        reject(new Error('Recording stop timeout'));
      }, 5000);

      this.mediaRecorder.onstop = async () => {
        clearTimeout(timeout);
        
        try {
          const webmBlob = new Blob(this.chunks, { type: 'audio/webm' });
          
          if (webmBlob.size === 0) {
            logger.error('No audio data recorded');
            this.resetAudio();
            reject(new Error('No audio detected during recording'));
            return;
          }

          // Convert WebM to WAV format for better STT compatibility
          const audioContext = AudioContextManager.getInstance();
          await AudioContextManager.resume();
          
          const audioBuffer = await WAVEncoder.blobToAudioBuffer(webmBlob, audioContext);
          const wavBlob = WAVEncoder.encodeToWav(audioBuffer, 16000); // 16kHz for STT
          
          logger.info('Recording stopped and converted to WAV', {
            originalSize: webmBlob.size,
            wavSize: wavBlob.size,
            duration: audioBuffer.duration,
          });

          this.resetAudio();
          resolve(wavBlob);
        } catch (err) {
          logger.error('Failed to convert audio to WAV', err);
          this.resetAudio();
          reject(new Error('Failed to process audio recording'));
        }
      };

      this.mediaRecorder.stop();
    });
  }

  // Simplified WAV encoding for a single AudioBuffer
  static encodeWAV(buffer: AudioBuffer): Blob {
    const numOfChan = buffer.numberOfChannels;
    const length = buffer.length * numOfChan * 2 + 44;
    const outBuffer = new ArrayBuffer(length);
    const view = new DataView(outBuffer);
    const channels = [];
    let i;
    let sample;
    let offset = 0;
    let pos = 0;

    // write WAVE header
    setUint32(0x46464952);                         // "RIFF"
    setUint32(length - 8);                         // file length - 8
    setUint32(0x45564157);                         // "WAVE"

    setUint32(0x20746d66);                         // "fmt " chunk
    setUint32(16);                                 // length = 16
    setUint16(1);                                  // PCM (uncompressed)
    setUint16(numOfChan);
    setUint32(buffer.sampleRate);
    setUint32(buffer.sampleRate * 2 * numOfChan);  // avg. bytes/sec
    setUint16(numOfChan * 2);                      // block-align
    setUint16(16);                                 // 16-bit (hardcoded)

    setUint32(0x61746164);                         // "data" - chunk
    setUint32(length - pos - 4);                   // chunk length

    // write interleaved data
    for (i = 0; i < buffer.numberOfChannels; i++)
      channels.push(buffer.getChannelData(i));

    while (pos < length) {
      for (i = 0; i < numOfChan; i++) {             // interleave channels
        sample = Math.max(-1, Math.min(1, channels[i][offset])); // clamp
        sample = (sample < 0 ? sample * 0x8000 : sample * 0x7FFF); // scale to 16-bit signed int
        view.setInt16(pos, sample, true);          // write 16-bit sample
        pos += 2;
      }
      offset++;                                     // next source sample
    }

    return new Blob([outBuffer], { type: 'audio/wav' });

    function setUint16(data: number) {
      view.setUint16(pos, data, true);
      pos += 2;
    }

    function setUint32(data: number) {
      view.setUint32(pos, data, true);
      pos += 4;
    }
  }

  resetAudio() {
    try {
      this.micStream?.getTracks().forEach(t => t.stop());
      this.tabStream?.getTracks().forEach(t => t.stop());
    } catch (err) {
      logger.warn('Error stopping tracks', err);
    }
    
    this.micStream = null;
    this.tabStream = null;
    this.mixedStream = null;
    this.mediaRecorder = null;
    this.mixer?.stop();
    this.mixer = null;
    this.chunks = [];
  }

  getMicrophoneStream() { return this.micStream; }
  getTabAudioStream() { return this.tabStream; }
  getMixedStream() { return this.mixedStream; }
  
  getAudioContext() { return this.mixer?.getAudioContext(); }

  private getMicrophoneErrorMessage(error: any): string {
    if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
      return 'Microphone permission denied. Please allow microphone access in your browser settings.';
    }
    if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
      return 'No microphone found. Please connect a microphone and try again.';
    }
    if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
      return 'Microphone is already in use by another application.';
    }
    if (error.name === 'OverconstrainedError') {
      return 'Microphone does not support the requested audio constraints.';
    }
    return `Failed to access microphone: ${error.message || 'Unknown error'}`;
  }

  private getTabAudioErrorMessage(error: any): string {
    if (error.message?.includes('No audio tracks')) {
      return 'Tab audio not available. Please ensure the tab is playing audio and "Share audio" is checked.';
    }
    if (error.name === 'NotAllowedError' || error.message?.includes('cancelled')) {
      return 'Screen sharing cancelled by user.';
    }
    if (error.name === 'NotSupportedError') {
      return 'Tab audio not available in this browser. Please use Chrome, Edge, or a compatible browser.';
    }
    if (error.name === 'NotFoundError') {
      return 'No tab audio source found. Please try again.';
    }
    return `Failed to capture tab audio: ${error.message || 'Unknown error'}`;
  }
}
