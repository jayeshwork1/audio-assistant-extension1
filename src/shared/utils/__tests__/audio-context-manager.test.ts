import { AudioContextManager } from '../audio-context-manager';

// Mock AudioContext
class MockAudioContext {
  state: AudioContextState = 'running';
  sampleRate = 16000;

  async resume() {
    this.state = 'running';
  }

  async suspend() {
    this.state = 'suspended';
  }

  async close() {
    this.state = 'closed';
  }
}

(global as any).AudioContext = MockAudioContext;

describe('AudioContextManager', () => {
  beforeEach(() => {
    // Reset singleton state between tests
    (AudioContextManager as any).instance = null;
    AudioContextManager.resetRefCount();
  });

  describe('getInstance', () => {
    it('should create a singleton AudioContext', () => {
      const context1 = AudioContextManager.getInstance();
      const context2 = AudioContextManager.getInstance();

      expect(context1).toBe(context2);
      expect(context1).toBeInstanceOf(MockAudioContext);
    });

    it('should create AudioContext with 16kHz sample rate', () => {
      const context = AudioContextManager.getInstance();

      expect(context.sampleRate).toBe(16000);
    });

    it('should recreate context if closed', async () => {
      const context1 = AudioContextManager.getInstance();
      await AudioContextManager.close();
      
      const context2 = AudioContextManager.getInstance();

      expect(context2).not.toBe(context1);
      expect(context2.state).toBe('running');
    });
  });

  describe('resume', () => {
    it('should resume suspended context', async () => {
      const context = AudioContextManager.getInstance();
      await AudioContextManager.suspend();
      
      expect(context.state).toBe('suspended');
      
      await AudioContextManager.resume();
      
      expect(context.state).toBe('running');
    });

    it('should not throw if context is already running', async () => {
      AudioContextManager.getInstance();
      
      await expect(AudioContextManager.resume()).resolves.not.toThrow();
    });
  });

  describe('suspend', () => {
    it('should suspend running context', async () => {
      const context = AudioContextManager.getInstance();
      
      await AudioContextManager.suspend();
      
      expect(context.state).toBe('suspended');
    });
  });

  describe('close', () => {
    it('should close context when ref count reaches zero', async () => {
      const context = AudioContextManager.getInstance();
      
      await AudioContextManager.close();
      
      expect(context.state).toBe('closed');
    });

    it('should not close if there are remaining references', async () => {
      const context = AudioContextManager.getInstance();
      AudioContextManager.getInstance(); // Second reference
      
      await AudioContextManager.close();
      
      expect(context.state).toBe('running');
    });
  });

  describe('getState', () => {
    it('should return current context state', () => {
      AudioContextManager.getInstance();
      
      const state = AudioContextManager.getState();
      
      expect(state).toBe('running');
    });

    it('should return null if no context exists', () => {
      const state = AudioContextManager.getState();
      
      expect(state).toBeNull();
    });
  });

  describe('getSampleRate', () => {
    it('should return context sample rate', () => {
      AudioContextManager.getInstance();
      
      const sampleRate = AudioContextManager.getSampleRate();
      
      expect(sampleRate).toBe(16000);
    });

    it('should return default 16000 if no context exists', () => {
      const sampleRate = AudioContextManager.getSampleRate();
      
      expect(sampleRate).toBe(16000);
    });
  });
});
