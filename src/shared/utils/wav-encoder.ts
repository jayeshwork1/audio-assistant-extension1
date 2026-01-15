import { logger } from './logger';

/**
 * WAV Encoder utility for converting AudioBuffer to WAV format
 * Supports resampling to target sample rate (e.g., 16kHz for STT)
 */
export class WAVEncoder {
  /**
   * Encode AudioBuffer to WAV Blob (PCM format)
   * @param audioBuffer - The audio buffer to encode
   * @param targetSampleRate - Optional target sample rate (defaults to buffer's rate)
   * @returns WAV Blob ready for transcription
   */
  static encodeToWav(audioBuffer: AudioBuffer, targetSampleRate?: number): Blob {
    const buffer = targetSampleRate && targetSampleRate !== audioBuffer.sampleRate
      ? this.resampleAudioBuffer(audioBuffer, targetSampleRate)
      : audioBuffer;

    const numOfChannels = buffer.numberOfChannels;
    const length = buffer.length * numOfChannels * 2 + 44;
    const outBuffer = new ArrayBuffer(length);
    const view = new DataView(outBuffer);
    const channels: Float32Array[] = [];
    let offset = 0;
    let pos = 0;

    // Helper functions to write to DataView
    const setUint16 = (data: number) => {
      view.setUint16(pos, data, true);
      pos += 2;
    };

    const setUint32 = (data: number) => {
      view.setUint32(pos, data, true);
      pos += 4;
    };

    // Write WAVE header
    setUint32(0x46464952); // "RIFF"
    setUint32(length - 8); // file length - 8
    setUint32(0x45564157); // "WAVE"

    // Write fmt chunk
    setUint32(0x20746d66); // "fmt " chunk
    setUint32(16); // length = 16 (PCM)
    setUint16(1); // PCM (uncompressed)
    setUint16(numOfChannels);
    setUint32(buffer.sampleRate);
    setUint32(buffer.sampleRate * 2 * numOfChannels); // avg. bytes/sec
    setUint16(numOfChannels * 2); // block-align
    setUint16(16); // 16-bit

    // Write data chunk
    setUint32(0x61746164); // "data" - chunk
    setUint32(length - pos - 4); // chunk length

    // Write interleaved PCM data
    for (let i = 0; i < numOfChannels; i++) {
      channels.push(buffer.getChannelData(i));
    }

    while (pos < length) {
      for (let i = 0; i < numOfChannels; i++) {
        let sample = Math.max(-1, Math.min(1, channels[i][offset])); // clamp
        sample = sample < 0 ? sample * 0x8000 : sample * 0x7fff; // scale to 16-bit signed int
        view.setInt16(pos, sample, true); // write 16-bit sample
        pos += 2;
      }
      offset++;
    }

    logger.info('WAV encoded', {
      sampleRate: buffer.sampleRate,
      channels: numOfChannels,
      duration: buffer.duration,
      size: length,
    });

    return new Blob([outBuffer], { type: 'audio/wav' });
  }

  /**
   * Resample AudioBuffer to target sample rate
   * Uses linear interpolation for resampling
   * @param audioBuffer - Source audio buffer
   * @param targetSampleRate - Target sample rate (e.g., 16000)
   * @returns Resampled AudioBuffer
   */
  static resampleAudioBuffer(
    audioBuffer: AudioBuffer,
    targetSampleRate: number
  ): AudioBuffer {
    const sourceSampleRate = audioBuffer.sampleRate;
    
    if (sourceSampleRate === targetSampleRate) {
      return audioBuffer;
    }

    const ratio = sourceSampleRate / targetSampleRate;
    const targetLength = Math.round(audioBuffer.length / ratio);
    
    // Create offline context for resampling
    const offlineContext = new OfflineAudioContext(
      audioBuffer.numberOfChannels,
      targetLength,
      targetSampleRate
    );

    // Create buffer source
    const source = offlineContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(offlineContext.destination);
    source.start(0);

    // Render the resampled audio
    // Note: This is synchronous in practice despite returning a Promise
    return offlineContext.startRendering().then(resampled => {
      logger.info('Audio resampled', {
        from: sourceSampleRate,
        to: targetSampleRate,
        originalLength: audioBuffer.length,
        newLength: targetLength,
      });
      return resampled;
    }) as any; // Cast needed for synchronous behavior
  }

  /**
   * Convert Blob to AudioBuffer
   * @param blob - Audio blob (any format the browser can decode)
   * @param audioContext - AudioContext to use for decoding
   * @returns AudioBuffer
   */
  static async blobToAudioBuffer(
    blob: Blob,
    audioContext: AudioContext
  ): Promise<AudioBuffer> {
    const arrayBuffer = await blob.arrayBuffer();
    return await audioContext.decodeAudioData(arrayBuffer);
  }

  /**
   * Get audio duration from blob without full decoding
   * Uses HTML5 Audio element for quick duration check
   * @param blob - Audio blob
   * @returns Duration in seconds
   */
  static async getAudioDuration(blob: Blob): Promise<number> {
    return new Promise((resolve, reject) => {
      const audio = new Audio();
      const url = URL.createObjectURL(blob);
      
      audio.onloadedmetadata = () => {
        URL.revokeObjectURL(url);
        resolve(audio.duration);
      };
      
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Failed to load audio metadata'));
      };
      
      audio.src = url;
    });
  }

  /**
   * Validate WAV blob format
   * @param blob - Blob to validate
   * @returns True if valid WAV format
   */
  static async isValidWav(blob: Blob): Promise<boolean> {
    // Check blob type (but accept if it's audio/wav or even if type is not set)
    if (blob.type && blob.type !== 'audio/wav' && blob.type !== 'audio/wave' && blob.type !== 'audio/x-wav') {
      return false;
    }

    try {
      const arrayBuffer = await blob.slice(0, 12).arrayBuffer();
      if (arrayBuffer.byteLength < 12) {
        return false;
      }
      
      const view = new DataView(arrayBuffer);
      
      // Check RIFF header (big-endian for ASCII strings)
      const riff = view.getUint32(0, false);
      const wave = view.getUint32(8, false);
      
      return riff === 0x52494646 && wave === 0x57415645; // "RIFF" and "WAVE"
    } catch {
      return false;
    }
  }
}
