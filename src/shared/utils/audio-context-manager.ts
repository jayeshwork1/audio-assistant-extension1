import { logger } from './logger';

/**
 * Singleton AudioContext manager to prevent memory leaks
 * Browsers limit the number of AudioContext instances (~6)
 * Reusing a single instance prevents crashes from repeated recordings
 */
export class AudioContextManager {
  private static instance: AudioContext | null = null;
  private static refCount: number = 0;

  /**
   * Get or create the singleton AudioContext instance
   */
  static getInstance(): AudioContext {
    if (!this.instance || this.instance.state === 'closed') {
      this.instance = new AudioContext({
        sampleRate: 16000, // Standard for STT providers
      });
      logger.info('AudioContext created', { sampleRate: this.instance.sampleRate });
    }
    this.refCount++;
    return this.instance;
  }

  /**
   * Resume the AudioContext if it's suspended
   * Required for Chrome autoplay policy
   */
  static async resume(): Promise<void> {
    if (this.instance && this.instance.state === 'suspended') {
      await this.instance.resume();
      logger.info('AudioContext resumed');
    }
  }

  /**
   * Suspend the AudioContext to save resources
   * Does NOT close it - can be resumed later
   */
  static async suspend(): Promise<void> {
    if (this.instance && this.instance.state === 'running') {
      await this.instance.suspend();
      logger.info('AudioContext suspended');
    }
  }

  /**
   * Close and destroy the AudioContext
   * Only call when completely done (e.g., extension unload)
   */
  static async close(): Promise<void> {
    this.refCount = Math.max(0, this.refCount - 1);
    
    // Only close if no more references
    if (this.refCount === 0 && this.instance) {
      await this.instance.close();
      logger.info('AudioContext closed');
      this.instance = null;
    }
  }

  /**
   * Get the current AudioContext state
   */
  static getState(): AudioContextState | null {
    return this.instance?.state || null;
  }

  /**
   * Get the sample rate of the current AudioContext
   */
  static getSampleRate(): number {
    return this.instance?.sampleRate || 16000;
  }

  /**
   * Reset the reference count (for testing)
   */
  static resetRefCount(): void {
    this.refCount = 0;
  }
}
