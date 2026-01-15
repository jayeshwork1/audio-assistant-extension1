import React, { useState } from 'react';
import { UserSettings } from '../../shared/types/settings';
import { STTProviderType, AIProviderType } from '../../shared/types/providers';
import { ResponseStyle } from '../../shared/types/response-styles';
import { ProviderSelector } from './ProviderSelector';
import { ApiKeyInput } from './ApiKeyInput';
import { LanguageSelector } from './LanguageSelector';
import { STT_PROVIDERS, AI_PROVIDERS } from '../../shared/utils/constants';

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

  const [apiKeyInput, setApiKeyInput] = useState(settings.aiApiKey);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [apiKeyStatus, setApiKeyStatus] = useState<'valid' | 'invalid' | 'not-configured'>(
    settings.aiApiKey.length > 0 ? 'valid' : 'not-configured'
  );

  const handleApiKeySave = () => {
    const isValid = apiKeyInput.trim().length > 0;
    onUpdate({ aiApiKey: apiKeyInput });
    setApiKeyStatus(isValid ? 'valid' : 'not-configured');
    setShowApiKeyModal(false);
  };

  const maskApiKey = (key: string) => {
    if (!key || key.length === 0) return '';
    const start = key.substring(0, 4);
    const masked = '•'.repeat(Math.max(0, key.length - 8));
    const end = key.substring(key.length - 4);
    return `${start}${masked}${end}`;
  };

  const getModelsForProvider = (provider: AIProviderType): string[] => {
    const providerInfo = AI_PROVIDERS.find(p => p.id === provider);
    return providerInfo?.models || [];
  };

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

        {/* AI Response Settings Section */}
        <div className="ai-response-settings">
          <h4>AI Response Settings</h4>

          {/* Enable AI Responses Toggle */}
          <div className="setting-row">
            <label>
              <input
                type="checkbox"
                checked={settings.aiResponsesEnabled}
                onChange={(e) => onUpdate({ aiResponsesEnabled: e.target.checked })}
              />
              Enable AI Responses
            </label>
          </div>

          {/* AI Model Selection */}
          {settings.aiResponsesEnabled && (
            <>
              <div className="setting-row">
                <label>AI Model:</label>
                <select
                  value={settings.aiModel?.[settings.aiProvider] || getModelsForProvider(settings.aiProvider)[0]}
                  onChange={(e) => onUpdate({
                    aiModel: {
                      ...settings.aiModel,
                      claude: e.target.value as string,
                      gpt4: e.target.value as string,
                      gemini: e.target.value as string,
                      groq: e.target.value as string,
                      custom: e.target.value as string,
                    }
                  })}
                >
                  {getModelsForProvider(settings.aiProvider).map(model => (
                    <option key={model} value={model}>{model}</option>
                  ))}
                </select>
              </div>

              {/* Default Response Style */}
              <div className="setting-row">
                <label>Default Response Style:</label>
                <select
                  value={settings.defaultResponseStyle}
                  onChange={(e) => onUpdate({ defaultResponseStyle: e.target.value as ResponseStyle })}
                >
                  <option value={ResponseStyle.FORMAL}>Formal</option>
                  <option value={ResponseStyle.CASUAL}>Casual</option>
                  <option value={ResponseStyle.TECHNICAL}>Technical</option>
                  <option value={ResponseStyle.ELI5}>Explain Like I'm 5</option>
                  <option value={ResponseStyle.FUNNY}>Funny</option>
                  <option value={ResponseStyle.BULLET_POINTS}>Bullet Points</option>
                </select>
              </div>

              {/* Temperature Slider */}
              <div className="setting-row temperature-setting">
                <label>Temperature: {settings.aiTemperature.toFixed(1)}</label>
                <input
                  type="range"
                  min="0.0"
                  max="2.0"
                  step="0.1"
                  value={settings.aiTemperature}
                  onChange={(e) => onUpdate({ aiTemperature: parseFloat(e.target.value) })}
                />
                <span className="temperature-hint">
                  Low = focused, High = creative
                </span>
              </div>

              {/* API Key Management */}
              <div className="setting-row api-key-setting">
                <label>API Key:</label>
                <div className="api-key-display">
                  <span className="masked-key">
                    {settings.aiApiKey ? maskApiKey(settings.aiApiKey) : 'Not configured'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowApiKeyModal(true)}
                    className="update-api-key-btn"
                  >
                    Update
                  </button>
                </div>
                <div className={`api-key-status ${apiKeyStatus}`}>
                  {apiKeyStatus === 'valid' && '✓ Valid'}
                  {apiKeyStatus === 'invalid' && '✗ Invalid'}
                  {apiKeyStatus === 'not-configured' && 'Not configured'}
                </div>
                <p className="help-text">Required for AI response generation</p>
              </div>

              {/* Session Cleanup */}
              <div className="setting-row">
                <label>Session Cleanup:</label>
                <select
                  value={settings.sessionCleanupDays}
                  onChange={(e) => onUpdate({ sessionCleanupDays: parseInt(e.target.value) })}
                >
                  <option value={1}>1 day</option>
                  <option value={7}>7 days</option>
                  <option value={30}>30 days</option>
                  <option value={0}>Never</option>
                </select>
              </div>
            </>
          )}
        </div>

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

      {/* API Key Modal */}
      {showApiKeyModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h4>Update API Key</h4>
            <input
              type="password"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="Enter your API key"
            />
            <div className="modal-actions">
              <button type="button" onClick={() => setShowApiKeyModal(false)}>Cancel</button>
              <button type="button" onClick={handleApiKeySave}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
