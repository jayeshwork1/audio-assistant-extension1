import { logger } from './logger';
import { AudioContextManager } from './audio-context-manager';

export class AudioMixer {
  private audioContext: AudioContext | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private tabSource: MediaStreamAudioSourceNode | null = null;
  private micGain: GainNode | null = null;
  private tabGain: GainNode | null = null;
  private destination: MediaStreamAudioDestinationNode | null = null;
  private analyzers: AnalyserNode[] = [];
  private startTime: number = 0;

  constructor(initialGainSettings?: { micGain: number; tabGain: number }) {
    // Use singleton AudioContext to prevent memory leaks
    this.audioContext = AudioContextManager.getInstance();
    this.destination = this.audioContext.createMediaStreamDestination();
    
    this.micGain = this.audioContext.createGain();
    this.tabGain = this.audioContext.createGain();

    this.micGain.connect(this.destination);
    this.tabGain.connect(this.destination);

    // Apply initial gain settings or default 50/50 mix
    const micGainValue = initialGainSettings?.micGain ?? 0.5;
    const tabGainValue = initialGainSettings?.tabGain ?? 0.5;
    this.micGain.gain.value = micGainValue;
    this.tabGain.gain.value = tabGainValue;

    this.startTime = Date.now();
  }

  async mixStreams(micStream: MediaStream | null, tabStream: MediaStream | null): Promise<MediaStream> {
    if (!this.audioContext || !this.destination) {
      throw new Error('AudioMixer not initialized');
    }

    if (micStream) {
      this.micSource = this.audioContext.createMediaStreamSource(micStream);
      this.micSource.connect(this.micGain!);
    }

    if (tabStream) {
      this.tabSource = this.audioContext.createMediaStreamSource(tabStream);
      this.tabSource.connect(this.tabGain!);
    }

    return this.destination.stream;
  }

  setMicrophoneGain(volume: number) {
    if (this.micGain) {
      this.micGain.gain.value = Math.max(0, Math.min(1, volume));
    }
  }

  setTabAudioGain(volume: number) {
    if (this.tabGain) {
      this.tabGain.gain.value = Math.max(0, Math.min(1, volume));
    }
  }

  setGain(micGain: number, tabGain: number) {
    this.setMicrophoneGain(micGain);
    this.setTabAudioGain(tabGain);
  }

  getMixedStream(): MediaStream | null {
    return this.destination?.stream || null;
  }

  getAudioDuration(): number {
    return (Date.now() - this.startTime) / 1000;
  }

  createAnalyzer(): AnalyserNode | null {
    if (!this.audioContext) return null;
    
    const analyzer = this.audioContext.createAnalyser();
    analyzer.fftSize = 2048;
    this.analyzers.push(analyzer);
    return analyzer;
  }

  disconnectAnalyzers() {
    this.analyzers.forEach(analyzer => {
      try {
        analyzer.disconnect();
      } catch (error) {
        logger.warn('Error disconnecting analyzer', error);
      }
    });
    this.analyzers = [];
  }

  stop() {
    // Disconnect all nodes
    this.micSource?.disconnect();
    this.tabSource?.disconnect();
    this.micGain?.disconnect();
    this.tabGain?.disconnect();
    this.destination?.disconnect();
    
    // Clean up analyzers
    this.disconnectAnalyzers();
    
    // DON'T close AudioContext - it's managed by AudioContextManager singleton
    // Just clean up references
    this.micSource = null;
    this.tabSource = null;
    this.micGain = null;
    this.tabGain = null;
    this.destination = null;
    this.audioContext = null;
  }

  getAudioContext(): AudioContext | null {
    return this.audioContext;
  }
}
