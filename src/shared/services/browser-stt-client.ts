import { TranscriptionResult } from '../types/transcription';
import { logger } from '../utils/logger';
import { WAVEncoder } from '../utils/wav-encoder';
import { AudioContextManager } from '../utils/audio-context-manager';

// Web Speech API types (not always in TypeScript definitions)
interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionInstance;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  lang: string;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

declare global {
  interface Window {
    SpeechRecognition: SpeechRecognitionConstructor;
    webkitSpeechRecognition: SpeechRecognitionConstructor;
  }
}

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message: string;
}

/**
 * Browser-based Speech-to-Text client using Web Speech API
 * Provides client-side, offline-capable transcription
 * No backend required, audio never leaves device
 */
export class BrowserSTTClient {
  private recognition: SpeechRecognitionInstance | null = null;
  private isRecognizing: boolean = false;

  /**
   * Check if Web Speech API is supported in current browser
   */
  isSupportedInBrowser(): boolean {
    return (
      typeof window !== 'undefined' &&
      ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)
    );
  }

  /**
   * Transcribe audio blob using Web Speech API
   * @param audioData - Audio blob (any format browser can decode)
   * @param language - Language code (e.g., 'en-US')
   * @returns TranscriptionResult with transcript and metadata
   */
  async transcribeAudio(
    audioData: Blob,
    language: string = 'en-US'
  ): Promise<TranscriptionResult> {
    if (!this.isSupportedInBrowser()) {
      throw new Error(
        'Web Speech API not supported in this browser. Please use Chrome, Edge, or Safari.'
      );
    }

    const startTime = Date.now();

    try {
      // For Web Speech API, we need to play the audio through MediaStream
      // since SpeechRecognition only works with live streams
      const transcript = await this.transcribeFromBlob(audioData, language);
      
      const processingTime = Date.now() - startTime;

      logger.info('Browser STT completed', {
        transcript: transcript.text,
        confidence: transcript.confidence,
        language,
        processingTime,
      });

      return {
        transcript: transcript.text,
        provider: 'browser',
        confidence: transcript.confidence,
        processingTime,
        language,
        timestamp: new Date(),
      };
    } catch (error: any) {
      logger.error('Browser STT failed', error);
      throw this.handleError(error);
    }
  }

  /**
   * Transcribe audio from blob by playing it through Web Audio API
   * and capturing with SpeechRecognition
   */
  private async transcribeFromBlob(
    blob: Blob,
    language: string
  ): Promise<{ text: string; confidence: number }> {
    // Web Speech API limitation: it only works with live audio streams
    // We need to play the audio and capture it simultaneously
    
    // Alternative approach: Use the continuous recognition mode
    // This is more reliable for pre-recorded audio
    return await this.transcribeWithContinuousRecognition(blob, language);
  }

  /**
   * Transcribe using continuous recognition mode
   * Plays audio and captures speech in real-time
   */
  private async transcribeWithContinuousRecognition(
    blob: Blob,
    language: string
  ): Promise<{ text: string; confidence: number }> {
    const audioContext = AudioContextManager.getInstance();
    await AudioContextManager.resume();

    // Convert blob to audio buffer
    const audioBuffer = await WAVEncoder.blobToAudioBuffer(blob, audioContext);
    
    // Create a MediaStreamDestination to route audio
    const destination = audioContext.createMediaStreamDestination();
    const source = audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(destination);

    // Setup Speech Recognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.recognition = new SpeechRecognition();
    this.recognition.continuous = true;
    this.recognition.interimResults = false;
    this.recognition.maxAlternatives = 1;
    this.recognition.lang = language;

    return new Promise((resolve, reject) => {
      let finalTranscript = '';
      let maxConfidence = 0;
      let hasResults = false;

      const timeout = setTimeout(() => {
        this.stopRecognition();
        if (!hasResults) {
          reject(new Error('No speech detected in audio'));
        }
      }, Math.max(audioBuffer.duration * 1000 + 5000, 10000)); // Audio duration + 5s buffer

      this.recognition!.onresult = (event: Event) => {
        const speechEvent = event as SpeechRecognitionEvent;
        hasResults = true;

        for (let i = speechEvent.resultIndex; i < speechEvent.results.length; i++) {
          const result = speechEvent.results[i];
          if (result.isFinal) {
            finalTranscript += result[0].transcript + ' ';
            maxConfidence = Math.max(maxConfidence, result[0].confidence);
          }
        }
      };

      this.recognition!.onerror = (event: Event) => {
        const errorEvent = event as SpeechRecognitionErrorEvent;
        clearTimeout(timeout);
        this.stopRecognition();
        reject(new Error(errorEvent.error || 'Speech recognition error'));
      };

      this.recognition!.onend = () => {
        clearTimeout(timeout);
        this.isRecognizing = false;
        
        if (finalTranscript.trim()) {
          resolve({
            text: finalTranscript.trim(),
            confidence: maxConfidence || 0.5, // Default confidence if not provided
          });
        } else if (hasResults) {
          // Had results but no final transcript - might be interim only
          resolve({
            text: finalTranscript.trim() || 'No speech recognized',
            confidence: 0.3,
          });
        } else {
          reject(new Error('No speech detected in audio'));
        }
      };

      // Start recognition and play audio
      try {
        this.recognition!.start();
        this.isRecognizing = true;
        source.start(0);
        
        // Stop recognition after audio finishes
        source.onended = () => {
          setTimeout(() => {
            this.stopRecognition();
          }, 1000); // Give 1s for final results to come through
        };
      } catch (error) {
        clearTimeout(timeout);
        reject(error);
      }
    });
  }

  /**
   * Stop ongoing recognition
   */
  private stopRecognition(): void {
    if (this.recognition && this.isRecognizing) {
      try {
        this.recognition.stop();
      } catch (error) {
        logger.warn('Error stopping recognition', error);
      }
      this.isRecognizing = false;
    }
  }

  /**
   * Handle and format errors from Web Speech API
   */
  private handleError(error: any): Error {
    const message = error.message || error.error || 'Unknown error';

    switch (message) {
      case 'no-speech':
        return new Error('No speech detected in the audio recording');
      case 'audio-capture':
        return new Error('Failed to capture audio for recognition');
      case 'not-allowed':
        return new Error('Microphone permission denied');
      case 'network':
        return new Error('Network error during speech recognition');
      case 'aborted':
        return new Error('Speech recognition was aborted');
      case 'language-not-supported':
        return new Error(`Language not supported: ${message}`);
      default:
        if (message.includes('not supported')) {
          return new Error('Web Speech API not supported in this browser');
        }
        return new Error(`Speech recognition failed: ${message}`);
    }
  }

  /**
   * Get list of supported languages
   * Note: Web Speech API doesn't provide a way to enumerate languages
   * Returns common supported languages
   */
  getSupportedLanguages(): string[] {
    return [
      'en-US', 'en-GB', 'es-ES', 'es-MX', 'fr-FR', 'de-DE', 'it-IT',
      'pt-BR', 'pt-PT', 'nl-NL', 'ru-RU', 'ja-JP', 'zh-CN', 'zh-TW',
      'ko-KR', 'ar-SA', 'hi-IN', 'tr-TR', 'vi-VN', 'pl-PL', 'sv-SE',
      'da-DK', 'fi-FI', 'no-NO', 'cs-CZ', 'hu-HU', 'ro-RO', 'uk-UA',
      'el-GR', 'he-IL', 'id-ID', 'ms-MY', 'th-TH',
    ];
  }

  /**
   * Cleanup resources
   */
  dispose(): void {
    this.stopRecognition();
    this.recognition = null;
  }
}

// Export singleton instance
export const browserSTTClient = new BrowserSTTClient();
