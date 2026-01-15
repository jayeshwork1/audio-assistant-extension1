# Settings Guide

This guide describes all available settings in the Enhanced Audio Assistant extension.

## Overview

The extension provides comprehensive settings to customize audio capture, transcription, AI response generation, and more. All settings are persisted in `chrome.storage.local` and automatically loaded when the extension starts.

## Settings Categories

### Audio Settings

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| `audioMode` | string | `'mic-only'` | Audio capture mode: `'mic-only'`, `'tab-only'`, or `'mixed'` |
| `gainSettings.micGain` | number | `0.5` (50%) | Microphone input gain (0.0-1.0) |
| `gainSettings.tabGain` | number | `0.5` (50%) | Tab audio input gain (0.0-1.0) |

### Transcription Settings

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| `language` | string | `'en-US'` | Language for transcription (ISO language code) |
| `sttProvider` | enum | `BROWSER` | STT provider: `BROWSER`, `GROQ`, `WHISPER_CPP`, `OPENAI`, `CLAUDE` |
| `sttProviderFallback` | enum | `GROQ` | Fallback STT provider when primary fails |
| `sendAudioToBackend` | boolean | `false` | Enable cloud-based transcription |
| `autoSave` | boolean | `true` | Automatically save transcripts to history |

### AI Response Settings (Task 4)

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| `aiProvider` | enum | `CLAUDE` | AI provider: `CLAUDE`, `GPT4`, `GEMINI`, `GROQ` |
| `aiModel` | object | `{}` | Model to use per provider (e.g., `{ claude: 'claude-3-sonnet' }`) |
| `aiApiKey` | string | `''` | API key for AI provider |
| `aiResponsesEnabled` | boolean | `true` | Enable/disable AI response generation |
| `defaultResponseStyle` | enum | `FORMAL` | Default response style |
| `aiTemperature` | number | `1.0` | AI creativity level (0.0-2.0) |
| `sessionCleanupDays` | number | `7` | Auto-cleanup sessions older than X days (0 = never) |

### API Keys

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| `apiKeys` | object | `{}` | API keys for various services (key-value pairs) |

## Setting Details

### Audio Mode

**Options:**
- `mic-only`: Record only microphone audio
- `tab-only`: Record only browser tab audio
- `mixed`: Record both microphone and tab audio mixed together

**Use Cases:**
- `mic-only`: Taking notes from spoken words
- `tab-only`: Transcribing video calls, podcasts, or videos
- `mixed`: Capturing both user voice and audio from video call

### Audio Gain

**Range:** 0.0 (muted) to 1.0 (100% gain, no amplification)

**Recommendations:**
- Start with 0.5 for both inputs
- Increase mic gain if recording from far away
- Increase tab gain if audio from video is too quiet
- Be careful not to set gain too high (can cause clipping/distortion)

### Language

**Supported Languages:** 50+ languages including:
- English (US/UK)
- Spanish (Spain/Mexico)
- French, German, Italian
- Portuguese (Brazil/Portugal)
- Chinese (Simplified/Traditional)
- Japanese, Korean
- And many more...

**Format:** ISO 639-1 language code with ISO 3166-1 alpha-2 country code (e.g., `en-US`, `es-MX`)

### STT Providers

#### Browser Speech API
- **Cost:** Free
- **Backend:** No (runs locally)
- **API Key:** Not required
- **Quality:** Good for common languages, limited for others
- **Use When:** You want free transcription without setup

#### Groq
- **Cost:** Free (limited)
- **Backend:** Yes
- **API Key:** Not required
- **Quality:** Excellent, very fast
- **Use When:** You need fast, high-quality transcription

#### Whisper.cpp
- **Cost:** Free
- **Backend:** Yes (local server)
- **API Key:** Not required
- **Quality:** Excellent for many languages
- **Use When:** You have a local Whisper.cpp server

#### OpenAI
- **Cost:** Paid
- **Backend:** Yes
- **API Key:** Required
- **Quality:** Excellent, supports many languages
- **Use When:** You need the best accuracy and can pay

#### Claude
- **Cost:** Paid
- **Backend:** Yes
- **API Key:** Required
- **Quality:** Excellent
- **Use When:** You want Claude's transcription quality

### AI Providers

#### Claude
- **Models:** `claude-3-opus`, `claude-3-sonnet`
- **Strengths:** Excellent reasoning, good at following instructions
- **Cost:** Paid per token
- **API Key:** Required

#### GPT-4
- **Models:** `gpt-4`, `gpt-4-turbo`
- **Strengths:** Very capable, good at technical topics
- **Cost:** Paid per token
- **API Key:** Required

#### Gemini
- **Models:** `gemini-pro`, `gemini-1.5-pro`
- **Strengths:** Google's latest model, good at creative tasks
- **Cost:** Paid per token
- **API Key:** Required

#### Groq
- **Models:** `llama3-70b`, `mixtral-8x7b`
- **Strengths:** Very fast, free tier available
- **Cost:** Free (limited) or paid
- **API Key:** Required for some models

### Response Styles

#### Formal
- Professional and formal tone
- Best for business meetings, reports
- Example: "The team discussed the implementation of the new API."

#### Casual
- Relaxed and friendly tone
- Best for informal conversations, casual meetings
- Example: "We talked about building the new API."

#### Technical
- Detailed technical explanations
- Best for engineering discussions, code reviews
- Example: "The API architecture uses REST endpoints with JSON payloads."

#### ELI5 (Explain Like I'm 5)
- Simple language, analogies
- Best for complex topics, learning
- Example: "The API is like a waiter at a restaurant - it takes your order and brings back what you asked for."

#### Funny
- Humorous tone
- Best for lightening the mood
- Example: "We're building an API that's going to be amazing (fingers crossed)!"

#### Bullet Points
- Organized as bullet points
- Best for summaries, action items
- Example:
  - Discussed API architecture
  - Decided on REST endpoints
  - Next steps: Implementation

### Temperature

**Range:** 0.0 to 2.0

**Behavior:**
- `0.0`: Very focused, deterministic, consistent
- `0.7`: Balanced (recommended for most use cases)
- `1.0`: More creative, varied (default)
- `1.5`: Very creative, more randomness
- `2.0`: Maximum creativity, less coherent

**Recommendations:**
- Use 0.0-0.3 for factual, precise responses
- Use 0.7-1.0 for balanced responses (most cases)
- Use 1.2-2.0 for creative writing, brainstorming

### Session Cleanup

**Options:**
- `1 day`: Clean up sessions older than 1 day
- `7 days`: Clean up sessions older than 7 days (default)
- `30 days`: Clean up sessions older than 30 days
- `0` (Never): Never clean up sessions

**Recommendations:**
- Use 1-7 days if you generate many responses
- Use 30 days if you want to keep history longer
- Use Never if storage space is not a concern

**Storage Limits:**
- Maximum 20 messages per session
- Maximum 10 sessions total
- Old sessions beyond cleanup are automatically deleted

## API Key Management

### Security Best Practices

1. **Never share your API keys**
2. **Rotate keys regularly** - Update your API keys periodically
3. **Use environment variables** - Don't hardcode keys in source code
4. **Monitor usage** - Check your API provider dashboard for unusual activity
5. **Set limits** - Configure rate limits on your API provider account
6. **Use scoped keys** - Create API keys with limited permissions when possible

### Where to Get API Keys

#### Claude (Anthropic)
1. Go to https://console.anthropic.com/
2. Sign in or create an account
3. Go to API Keys section
4. Create a new API key
5. Copy and paste into extension settings

#### OpenAI (GPT-4)
1. Go to https://platform.openai.com/api-keys
2. Sign in or create an account
3. Click "Create new secret key"
4. Copy and paste into extension settings

#### Google (Gemini)
1. Go to https://makersuite.google.com/app/apikey
2. Sign in to your Google account
3. Create a new API key
4. Copy and paste into extension settings

#### Groq
1. Go to https://console.groq.com/keys
2. Sign in or create an account
3. Create a new API key
4. Copy and paste into extension settings

### API Key Validation

The extension validates API keys by:
1. Checking if the key is not empty
2. Using the key to make a test request to the provider
3. Displaying validation status (✓ Valid / ✗ Invalid / Not configured)

**Note:** Invalid API keys will cause all AI response generation to fail.

## Storage

All settings are stored in `chrome.storage.local`:

```javascript
chrome.storage.local.get(null, (data) => {
  console.log(data);
  // Example output:
  // {
  //   audioMode: 'mic-only',
  //   language: 'en-US',
  //   sttProvider: 'browser',
  //   aiProvider: 'claude',
  //   aiModel: { claude: 'claude-3-sonnet' },
  //   aiApiKey: 'sk-ant-...',
  //   aiResponsesEnabled: true,
  //   defaultResponseStyle: 'formal',
  //   aiTemperature: 1.0,
  //   sessionCleanupDays: 7,
  //   autoSave: true,
  //   gainSettings: {
  //     micGain: 0.5,
  //     tabGain: 0.5,
  //   },
  //   apiKeys: {},
  // }
});
```

## Default Settings

```typescript
{
  audioMode: 'mic-only',
  language: 'en-US',
  sttProvider: 'browser',
  sttProviderFallback: 'groq',
  sendAudioToBackend: false,
  aiProvider: 'claude',
  aiModel: {},
  apiKeys: {},
  autoSave: true,
  gainSettings: {
    micGain: 0.5,
    tabGain: 0.5,
  },
  aiResponsesEnabled: true,
  defaultResponseStyle: 'formal',
  aiApiKey: '',
  aiTemperature: 1.0,
  sessionCleanupDays: 7,
}
```

## Resetting Settings

To reset all settings to defaults:

```javascript
const { DEFAULT_SETTINGS } = await import('./shared/types/settings');
chrome.storage.local.set(DEFAULT_SETTINGS);
```

To reset a specific setting:

```javascript
chrome.storage.local.set({
  aiTemperature: 1.0,
  aiApiKey: '',
});
```

## Programmatically Accessing Settings

```javascript
import { settingsService } from './shared/services/settings-service';

// Get all settings
const settings = await settingsService.getSettings();

// Get a specific setting
const apiKey = await settingsService.get('aiApiKey');

// Update a setting
await settingsService.update({
  aiTemperature: 1.5,
  defaultResponseStyle: 'casual',
});

// Listen for setting changes
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.aiTemperature) {
    console.log('Temperature changed:', changes.aiTemperature.newValue);
  }
});
```

## Troubleshooting

### Settings Not Persisting

**Problem:** Settings reset after restarting browser

**Solution:**
- Check browser storage permissions for the extension
- Ensure `chrome.storage.local` is enabled
- Check browser console for errors

### API Key Not Working

**Problem:** "Invalid API key" error

**Solution:**
- Verify the key is correct (copy-paste directly from provider)
- Check if the key has been revoked or expired
- Verify the key has the required permissions
- Check your provider account status

### AI Responses Not Generating

**Problem:** No AI responses appear

**Solution:**
- Check if `aiResponsesEnabled` is true
- Verify API key is valid
- Check provider is selected and model is configured
- Check network connectivity
- Check backend is running (if using backend)

### Transcription Quality Poor

**Problem:** Transcript has many errors

**Solution:**
- Try a different STT provider
- Check audio gain settings
- Ensure clear audio input
- Try adjusting microphone sensitivity
- Check if language matches spoken language

### Storage Full

**Problem:** Cannot save new sessions

**Solution:**
- Reduce `sessionCleanupDays` to clean up old sessions
- Manually clear old sessions using `clearOldSessions()`
- Reduce audio gain to prevent excessive recording
