import { AudioMode } from './audio';
import { STTProviderType, AIProviderType } from './providers';

export interface UserSettings {
  audioMode: AudioMode;
  language: string;
  sttProvider: STTProviderType;
  sttProviderFallback?: STTProviderType;
  sendAudioToBackend: boolean;
  aiProvider: AIProviderType;
  aiModel?: Record<AIProviderType, string>;
  apiKeys: Record<string, string>;
  autoSave: boolean;
  gainSettings?: {
    micGain: number;
    tabGain: number;
  };
}

export const DEFAULT_SETTINGS: UserSettings = {
  audioMode: 'mic-only',
  language: 'en-US',
  sttProvider: STTProviderType.BROWSER,
  sttProviderFallback: STTProviderType.GROQ,
  sendAudioToBackend: false,
  aiProvider: AIProviderType.CLAUDE,
  apiKeys: {},
  autoSave: true,
  gainSettings: {
    micGain: 0.5,
    tabGain: 0.5,
  },
};
