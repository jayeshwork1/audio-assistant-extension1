import React from 'react';
import { UserSettings } from '../../shared/types/settings';
import { STTProviderType } from '../../shared/types/providers';
import { ProviderSelector } from './ProviderSelector';
import { ApiKeyInput } from './ApiKeyInput';
import { LanguageSelector } from './LanguageSelector';
import { STT_PROVIDERS } from '../../shared/utils/constants';

interface Props {
  settings: UserSettings;
  onUpdate: (settings: Partial<UserSettings>) => void;
  onClose: () => void;
}

export const SettingsPanel: React.FC<Props> = ({
  settings,
  onUpdate,
  onClose
}) => {
  const currentSTTProvider = STT_PROVIDERS.find(p => p.id === settings.sttProvider);
  const requiresBackend = currentSTTProvider?.requiresBackend ?? false;

  return (
    <div className="settings-panel">
      <div className="settings-header">
        <h3>Settings</h3>
        <button onClick={onClose}>Close</button>
      </div>
      
      <div className="settings-content">
        <LanguageSelector 
          selectedLanguage={settings.language}
          onLanguageChange={(lang) => onUpdate({ language: lang })}
        />

        <ProviderSelector 
          selectedSTT={settings.sttProvider}
          selectedAI={settings.aiProvider}
          onSTTChange={(stt) => onUpdate({ sttProvider: stt })}
          onAIChange={(ai) => onUpdate({ aiProvider: ai })}
        />

        {/* Cloud STT Toggle */}
        <div className="cloud-stt-section">
          <h4>Cloud Transcription</h4>
          <label>
            <input 
              type="checkbox" 
              checked={settings.sendAudioToBackend}
              onChange={(e) => onUpdate({ sendAudioToBackend: e.target.checked })}
            />
            Enable Cloud STT (sends audio to backend)
          </label>
          {settings.sendAudioToBackend && (
            <p className="warning-text">
              ⚠️ Audio will be sent to backend for transcription. Backend must be running.
            </p>
          )}
          {!settings.sendAudioToBackend && requiresBackend && (
            <p className="info-text">
              🔒 {currentSTTProvider?.name} requires backend. Falling back to Browser API.
            </p>
          )}
        </div>

        {/* Fallback Provider */}
        {settings.sendAudioToBackend && (
          <div className="fallback-provider">
            <h4>Fallback Provider</h4>
            <select 
              value={settings.sttProviderFallback || STTProviderType.GROQ}
              onChange={(e) => onUpdate({ sttProviderFallback: e.target.value as STTProviderType })}
            >
              {STT_PROVIDERS.filter(p => p.id !== STTProviderType.BROWSER).map(provider => (
                <option key={provider.id} value={provider.id}>
                  {provider.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Audio Gain Controls */}
        <div className="gain-controls">
          <h4>Audio Levels</h4>
          <div className="gain-slider">
            <label>Microphone Gain: {Math.round((settings.gainSettings?.micGain ?? 0.5) * 100)}%</label>
            <input 
              type="range"
              min="0"
              max="100"
              value={(settings.gainSettings?.micGain ?? 0.5) * 100}
              onChange={(e) => onUpdate({ 
                gainSettings: { 
                  ...settings.gainSettings, 
                  micGain: parseInt(e.target.value) / 100,
                  tabGain: settings.gainSettings?.tabGain ?? 0.5,
                } 
              })}
            />
          </div>
          <div className="gain-slider">
            <label>Tab Audio Gain: {Math.round((settings.gainSettings?.tabGain ?? 0.5) * 100)}%</label>
            <input 
              type="range"
              min="0"
              max="100"
              value={(settings.gainSettings?.tabGain ?? 0.5) * 100}
              onChange={(e) => onUpdate({ 
                gainSettings: { 
                  micGain: settings.gainSettings?.micGain ?? 0.5,
                  tabGain: parseInt(e.target.value) / 100,
                } 
              })}
            />
          </div>
        </div>

        <ApiKeyInput 
          apiKeys={settings.apiKeys}
          onSave={(keys) => onUpdate({ apiKeys: keys })}
        />

        <div className="advanced-settings">
          <label>
            <input 
              type="checkbox" 
              checked={settings.autoSave}
              onChange={(e) => onUpdate({ autoSave: e.target.checked })}
            />
            Auto-save transcripts
          </label>
        </div>
      </div>
    </div>
  );
};
