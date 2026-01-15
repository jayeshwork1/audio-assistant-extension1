import { BrowserSTTClient } from '../browser-stt-client';

describe('BrowserSTTClient', () => {
  let client: BrowserSTTClient;

  beforeEach(() => {
    client = new BrowserSTTClient();
  });

  afterEach(() => {
    client.dispose();
  });

  describe('isSupportedInBrowser', () => {
    it('should return false in test environment (no window)', () => {
      // In Jest/Node environment, there's no window object
      expect(client.isSupportedInBrowser()).toBe(false);
    });
  });

  describe('getSupportedLanguages', () => {
    it('should return list of supported languages', () => {
      const languages = client.getSupportedLanguages();

      expect(languages).toBeInstanceOf(Array);
      expect(languages.length).toBeGreaterThan(0);
      expect(languages).toContain('en-US');
      expect(languages).toContain('es-ES');
      expect(languages).toContain('fr-FR');
    });
  });

  describe('transcribeAudio', () => {
    it('should throw error if Web Speech API not supported', async () => {
      const blob = new Blob(['test'], { type: 'audio/wav' });

      await expect(client.transcribeAudio(blob, 'en-US')).rejects.toThrow(
        /not supported/i
      );
    });

    // Note: Full transcription tests with mocking would require complex setup
    // of AudioContext, MediaStream, and SpeechRecognition event flows.
    // These are better tested as integration tests in a real browser environment.
  });

  describe('dispose', () => {
    it('should clean up resources', () => {
      expect(() => client.dispose()).not.toThrow();
    });
  });
});
