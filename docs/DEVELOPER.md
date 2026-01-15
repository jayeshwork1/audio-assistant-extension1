# Developer Guide

This guide provides comprehensive information for developers working on the Enhanced Audio Assistant extension.

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Project Structure](#project-structure)
3. [Component Structure](#component-structure)
4. [Data Flow](#data-flow)
5. [Extending Functionality](#extending-functionality)
6. [Testing Guidelines](#testing-guidelines)
7. [Troubleshooting](#troubleshooting)

## Architecture Overview

The extension follows a clean, modular architecture with clear separation of concerns:

```
┌─────────────────────────────────────────────────────────────┐
│                     Popup (React UI)                       │
├─────────────────────────────────────────────────────────────┤
│  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐ │
│  │   Hooks       │  │  Components   │  │   Services    │ │
│  │               │  │               │  │               │ │
│  │ useAudio      │  │SettingsPanel  │  │AudioCapture   │ │
│  │ useSettings   │  │ TranscriptDisplay│ │Transcription  │ │
│  │ useAIResponse │  │AIResponse     │  │AIResponse     │ │
│  └───────────────┘  └───────────────┘  └───────────────┘ │
└─────────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────┐
│                  Shared Services                          │
├─────────────────────────────────────────────────────────────┤
│  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐ │
│  │  API Clients  │  │  Storage      │  │  Utilities    │ │
│  │               │  │               │  │               │ │
│  │apiClient      │  │chrome.storage │  │logger         │ │
│  │transcription  │  │               │  │audioContext   │ │
│  │AIResponse     │  │               │  │               │ │
│  └───────────────┘  └───────────────┘  └───────────────┘ │
└─────────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────┐
│               Chrome Extension APIs                        │
├─────────────────────────────────────────────────────────────┤
│  • chrome.storage.local (settings, sessions)               │
│  • chrome.runtime (message passing)                        │
│  • chrome.tabs (tab audio capture)                        │
│  • chrome.downloads (audio export)                         │
└─────────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────┐
│              Backend API (Optional)                        │
├─────────────────────────────────────────────────────────────┤
│  • /api/transcribe (STT services)                        │
│  • /api/generate-response (AI response generation)          │
└─────────────────────────────────────────────────────────────┘
```

### Key Principles

1. **Separation of Concerns**: UI logic in components/hooks, business logic in services
2. **Reactivity**: React hooks manage state and side effects
3. **Type Safety**: Full TypeScript coverage
4. **Testability**: Services are easily mockable, components testable with RTL
5. **Extensibility**: Plugin-style architecture for adding features

## Project Structure

```
src/
├── background/              # Background service worker
│   └── index.ts           # Service worker entry point
├── content/                # Content scripts
│   └── index.ts           # Tab audio capture
├── popup/                  # Popup UI (React app)
│   ├── App.tsx            # Main app component
│   ├── components/        # React components
│   │   ├── SettingsPanel.tsx
│   │   ├── TranscriptDisplay.tsx
│   │   ├── AIResponseDisplay.tsx
│   │   └── ...
│   ├── hooks/             # Custom React hooks
│   │   ├── useAudio.ts
│   │   ├── useSettings.ts
│   │   ├── useTranscription.ts
│   │   └── useAIResponse.ts
│   └── index.tsx          # Popup entry point
├── shared/                # Shared code (popup + background)
│   ├── services/          # Business logic services
│   │   ├── audio-capture-service.ts
│   │   ├── transcription-client.ts
│   │   ├── ai-response-client.ts
│   │   ├── conversation-memory-service.ts
│   │   ├── context-awareness-service.ts
│   │   └── response-style-service.ts
│   ├── types/             # TypeScript type definitions
│   │   ├── audio.ts
│   │   ├── settings.ts
│   │   ├── providers.ts
│   │   └── response-styles.ts
│   └── utils/             # Utility functions
│       ├── constants.ts
│       ├── logger.ts
│       ├── storage.ts
│       └── ...
└── __tests__/            # Integration and E2E tests
    ├── integration/
    └── e2e/
```

## Component Structure

### Popup Components

#### `App`
Main application component that orchestrates all other components.

**Responsibilities:**
- Manages global state
- Coordinates between hooks
- Renders layout

**Key Hooks:**
- `useAudio()` - Audio capture state
- `useSettings()` - User settings
- `useTranscription()` - Transcription state
- `useAIResponse()` - AI response generation

#### `SettingsPanel`
Settings configuration UI with sections for audio, transcription, and AI response settings.

**State Management:**
- Uses local React state for modal visibility
- Calls `onUpdate` callback for settings changes

**Key Features:**
- AI provider/model selection
- API key management
- Response style configuration
- Temperature control

#### `TranscriptDisplay`
Displays real-time transcription results.

**Features:**
- Live transcription updates
- Copy to clipboard
- Export functionality
- Timestamp display

#### `AIResponseDisplay`
Displays AI-generated responses with style controls.

**Features:**
- Response display with metadata
- Style switching (6 styles)
- Copy to clipboard
- Provider badge

#### `AudioSourceSelector`
Selects audio sources (mic, tab, or mixed).

**State:**
- Selected audio mode
- Available sources

#### `AudioLevelVisualizer`
Real-time audio level meter.

**State:**
- Current audio levels
- Peak detection
- Clipping indication

### Custom Hooks

#### `useAudio`
Manages audio capture and mixing.

**Returns:**
```typescript
{
  isRecording: boolean;
  audioMode: AudioMode;
  audioLevels: { mic: number; tab: number };
  startRecording: () => void;
  stopRecording: () => void;
  setAudioMode: (mode: AudioMode) => void;
}
```

#### `useSettings`
Manages user settings with persistence.

**Returns:**
```typescript
{
  settings: UserSettings;
  isLoading: boolean;
  updateSettings: (updates: Partial<UserSettings>) => void;
}
```

#### `useTranscription`
Manages STT (Speech-to-Text) transcription.

**Returns:**
```typescript
{
  transcript: string;
  isTranscribing: boolean;
  provider: STTProviderType;
  confidence: number;
  startTranscription: (audioBlob: Blob) => void;
  stopTranscription: () => void;
}
```

#### `useAIResponse`
Manages AI response generation and styling.

**Returns:**
```typescript
{
  response: AIResponseResult | null;
  isGenerating: boolean;
  error: string | null;
  generateResponse: (text: string, style: ResponseStyle) => void;
  applyStyle: (style: ResponseStyle) => void;
  copyResponse: () => void;
}
```

## Data Flow

### Audio Capture Flow

```
1. User clicks "Start Recording"
   ↓
2. useAudio.startRecording()
   ↓
3. AudioCaptureService.initializeAudio()
   - Request microphone access
   - Create AudioContext
   - Connect audio streams
   ↓
4. Audio Mixer combines sources
   - Mixes mic + tab if needed
   - Applies gain settings
   ↓
5. AudioLevelVisualizer updates
   - Real-time level updates
   - Peak detection
   ↓
6. Audio data encoded to WAV
   - WAVEncoder encodes chunks
   - Blob created
   ↓
7. Transcription triggered
   - Blob sent to STT service
   - Results displayed
```

### AI Response Generation Flow

```
1. User selects transcript text
   ↓
2. User selects response style
   ↓
3. User clicks "Generate Response"
   ↓
4. useAIResponse.generateResponse()
   ↓
5. ContextAwarenessService.detectContext()
   - Detects meeting type
   - Detects domain
   - Generates system prompt
   ↓
6. ConversationMemoryService.createSession()
   - Creates new session (if needed)
   - Adds user message to memory
   ↓
7. AIResponseClient.generateResponse()
   - Validates request
   - Sends to backend API
   - Handles errors
   ↓
8. Backend processes request
   - Applies selected provider/model
   - Uses context prompt
   - Generates response
   ↓
9. Response received
   - ResponseStyleService.applyStyle() (if style changed)
   - Add to conversation memory
   - Display to user
```

### Settings Persistence Flow

```
1. User changes setting
   ↓
2. SettingsPanel.onUpdate() called
   ↓
3. useSettings.updateSettings()
   ↓
4. settingsService.update()
   ↓
5. chrome.storage.local.set()
   - Persists to browser storage
   ↓
6. Chrome notifies all contexts
   ↓
7. Components re-render with new settings
```

## Extending Functionality

### Adding a New Response Style

1. **Add style enum value:**

```typescript
// src/shared/types/response-styles.ts
export enum ResponseStyle {
  FORMAL = 'formal',
  CASUAL = 'casual',
  TECHNICAL = 'technical',
  ELI5 = 'eli5',
  FUNNY = 'funny',
  BULLET_POINTS = 'bullet_points',
  YOUR_NEW_STYLE = 'your_new_style',  // Add here
}
```

2. **Implement style logic:**

```typescript
// src/shared/services/response-style-service.ts
private applyYourNewStyle(text: string): string {
  // Your style transformation logic
  return text.toUpperCase(); // Example
}

public applyStyle(text: string, style: ResponseStyle): StyledResponse {
  let styledText = text;

  switch (style) {
    case ResponseStyle.YOUR_NEW_STYLE:
      styledText = this.applyYourNewStyle(text);
      break;
    // ... other cases
  }

  return {
    styledText,
    metadata: {
      style,
      wordCount: styledText.split(/\s+/).length,
      appliedAt: new Date(),
    },
  };
}
```

3. **Add to UI dropdown:**

```typescript
// src/popup/components/SettingsPanel.tsx
<select value={settings.defaultResponseStyle}>
  {/* existing options */}
  <option value={ResponseStyle.YOUR_NEW_STYLE}>Your New Style</option>
</select>

// src/popup/components/ResponseStyleSelector.tsx
<select>
  {/* existing options */}
  <option value={ResponseStyle.YOUR_NEW_STYLE}>Your New Style</option>
</select>
```

4. **Add tests:**

```typescript
// src/shared/services/__tests__/response-style-service.test.ts
describe('Your New Style', () => {
  it('should apply your new style', () => {
    const styled = service.applyStyle('test text', ResponseStyle.YOUR_NEW_STYLE);
    expect(styled.styledText).toBeDefined();
    expect(styled.metadata.style).toBe(ResponseStyle.YOUR_NEW_STYLE);
  });
});
```

### Adding a New AI Provider

1. **Add provider enum value:**

```typescript
// src/shared/types/providers.ts
export enum AIProviderType {
  CLAUDE = 'claude',
  GPT4 = 'gpt4',
  GEMINI = 'gemini',
  GROQ = 'groq',
  YOUR_PROVIDER = 'your_provider',  // Add here
}

// src/shared/utils/constants.ts
export const AI_PROVIDERS = [
  // existing providers
  {
    id: AIProviderType.YOUR_PROVIDER,
    name: 'Your Provider Name',
    models: ['model-1', 'model-2'],
  },
];
```

2. **Add validation to AIResponseClient:**

```typescript
// src/shared/services/ai-response-client.ts
private validateRequest(request: AIGenerationRequest): void {
  // ... existing validation

  const validProviders = ['claude', 'gpt4', 'gemini', 'groq', 'your_provider'];
  if (!validProviders.includes(request.aiProvider)) {
    throw new Error(`Invalid AI provider. Must be one of: ${validProviders.join(', ')}`);
  }
}
```

3. **Update backend to support provider:**

```typescript
// Backend (Node.js/Express, for example)
app.post('/api/generate-response', async (req, res) => {
  const { aiProvider, text, ... } = req.body;

  let response;
  switch (aiProvider) {
    case 'your_provider':
      response = await yourProviderClient.generate(text);
      break;
    // ... other cases
  }

  res.json(response);
});
```

4. **Add tests:**

```typescript
// src/shared/services/__tests__/ai-response-client.test.ts
describe('Your Provider', () => {
  it('should accept your_provider as valid', async () => {
    const request = {
      text: 'Test',
      aiProvider: 'your_provider',
      responseStyle: 'formal',
      language: 'en-US',
    };

    // Test that request doesn't throw validation error
    expect(() => client.validateRequest(request)).not.toThrow();
  });
});
```

### Adding Custom Context Detection

1. **Extend context detection:**

```typescript
// src/shared/services/context-awareness-service.ts
detectDomain(text: string): { domain: Domain; confidence: number } {
  const lowerText = text.toLowerCase();

  const keywords: Record<Domain, string[]> = {
    [Domain.TECHNICAL]: [..., 'your_keyword'],  // Add keyword
    // ... existing domains
  };

  // ... rest of implementation
}
```

2. **Add new domain enum value (if needed):**

```typescript
// src/shared/types/response-styles.ts
export enum Domain {
  TECHNICAL = 'technical',
  BUSINESS = 'business',
  LEGAL = 'legal',
  MEDICAL = 'medical',
  CREATIVE = 'creative',
  GENERAL = 'general',
  YOUR_DOMAIN = 'your_domain',  // Add new domain
}
```

3. **Update system prompt generation:**

```typescript
generateSystemPrompt(context: DetectedContext, language: string = 'English'): string {
  const domainContext = context.domain !== Domain.GENERAL
    ? ` discussing ${context.domain} topics`
    : '';

  // Add your domain-specific prompt
  if (context.domain === Domain.YOUR_DOMAIN) {
    domainContext += ' with emphasis on your specific focus area';
  }

  // ... rest of implementation
}
```

### Adding Integration Tests

```typescript
// src/__tests__/integration/your-feature.test.ts
import { YourService } from '../../shared/services/your-service';

describe('Your Feature Integration', () => {
  let service: YourService;

  beforeEach(() => {
    service = new YourService();
    jest.clearAllMocks();
  });

  it('should complete end-to-end flow', async () => {
    // 1. Setup
    const input = 'test input';
    jest.spyOn(service, 'stepOne').mockResolvedValue('result1');
    jest.spyOn(service, 'stepTwo').mockResolvedValue('result2');

    // 2. Execute
    const result = await service.process(input);

    // 3. Verify
    expect(result).toBe('final result');
    expect(service.stepOne).toHaveBeenCalledWith(input);
    expect(service.stepTwo).toHaveBeenCalledWith('result1');
  });
});
```

### Adding E2E Tests

```typescript
// src/__tests__/e2e/your-workflow.e2e.test.ts
describe('Your Workflow E2E', () => {
  it('should complete full user journey', async () => {
    // 1. User performs action
    const actionResult = await userAction();

    // 2. System processes
    const processResult = await systemProcess(actionResult);

    // 3. User sees result
    expect(processResult).toBeVisible();
    expect(processResult).toHaveText('expected text');

    // 4. User can interact
    await userInteract(processResult);

    // 5. Verify final state
    expect(finalState).toBe('expected');
  });
});
```

## Testing Guidelines

### Unit Tests

**Location:** `src/shared/services/__tests__/`

**Framework:** Jest

**Best Practices:**
1. Test one thing per test
2. Use descriptive test names
3. Mock external dependencies
4. Test both success and error cases
5. Use `beforeEach`/`afterEach` for setup/teardown

**Example:**

```typescript
describe('AIResponseClient', () => {
  let client: AIResponseClient;

  beforeEach(() => {
    client = new AIResponseClient();
    jest.clearAllMocks();
  });

  describe('generateResponse', () => {
    it('should generate response successfully', async () => {
      const mockResponse = {
        text: 'Response',
        providerUsed: 'claude',
        modelUsed: 'claude-3-sonnet',
        tokensUsed: 100,
        processingTime: 1000,
        timestamp: new Date(),
      };

      jest.spyOn(apiClient, 'post').mockResolvedValue(mockResponse);

      const result = await client.generateResponse({
        text: 'Test',
        aiProvider: 'claude',
        responseStyle: 'formal',
        language: 'en-US',
      });

      expect(result.text).toBe('Response');
    });

    it('should throw error for empty text', async () => {
      await expect(
        client.generateResponse({
          text: '',
          aiProvider: 'claude',
          responseStyle: 'formal',
          language: 'en-US',
        })
      ).rejects.toThrow('Text is required for AI generation');
    });
  });
});
```

### Component Tests

**Location:** `src/popup/components/__tests__/`

**Framework:** React Testing Library + Jest

**Best Practices:**
1. Test user behavior, not implementation
2. Use `fireEvent` or `userEvent` for interactions
3. Query by accessible attributes (labels, roles, text)
4. Avoid querying by implementation details (classes, test IDs)
5. Test rendering, interactions, and state changes

**Example:**

```typescript
import { render, screen, fireEvent } from '@testing-library/react';
import { SettingsPanel } from '../SettingsPanel';

describe('SettingsPanel', () => {
  const mockOnUpdate = jest.fn();
  const mockOnClose = jest.fn();

  it('should render AI settings', () => {
    render(
      <SettingsPanel
        settings={mockSettings}
        onUpdate={mockOnUpdate}
        onClose={mockOnClose}
      />
    );

    expect(screen.getByText('AI Response Settings')).toBeInTheDocument();
  });

  it('should call onUpdate when temperature changes', () => {
    render(
      <SettingsPanel
        settings={mockSettings}
        onUpdate={mockOnUpdate}
        onClose={mockOnClose}
      />
    );

    const slider = screen.getByRole('slider');
    fireEvent.change(slider, { target: { value: '1.5' } });

    expect(mockOnUpdate).toHaveBeenCalledWith({ aiTemperature: 1.5 });
  });
});
```

### Integration Tests

**Location:** `src/__tests__/integration/`

**Framework:** Jest

**Best Practices:**
1. Test complete workflows
2. Test service interactions
3. Mock only external APIs (not internal services)
4. Verify end-to-end data flow
5. Test error recovery

**Example:**

```typescript
describe('AI Response Flow Integration', () => {
  it('should complete full response generation flow', async () => {
    // Mock only external API
    jest.spyOn(apiClient, 'post').mockResolvedValue(mockResponse);

    // Use real services
    const client = new AIResponseClient();
    const memory = new ConversationMemoryService();

    // Create session
    const session = await memory.createSession();

    // Generate response
    const response = await client.generateResponse(request);

    // Add to memory
    await memory.addMessage(session.id, {
      role: 'assistant',
      content: response.text,
      timestamp: response.timestamp,
    });

    // Verify
    const context = await memory.getContext(session.id);
    expect(context).toHaveLength(1);
    expect(context[0].content).toBe(response.text);
  });
});
```

### E2E Tests

**Location:** `src/__tests__/e2e/`

**Framework:** Jest

**Best Practices:**
1. Test complete user journeys
2. Simulate real user interactions
3. Test across multiple features
4. Verify UI behavior
5. Test error scenarios

**Example:**

```typescript
describe('User Journey E2E', () => {
  it('should complete record → transcribe → respond → copy flow', async () => {
    // Record audio
    const audioBlob = await recordAudio();

    // Transcribe
    const transcript = await transcribeAudio(audioBlob);
    expect(transcript).toBeDefined();

    // Generate response
    const response = await generateResponse(transcript);
    expect(response.text).toBeDefined();

    // Copy to clipboard
    await copyToClipboard(response.text);
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(response.text);
  });
});
```

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm test -- ai-response-client.test.ts

# Run tests matching pattern
npm test -- --testNamePattern="Your Test Name"
```

## Troubleshooting

### Common Issues

#### Tests Failing with "chrome is not defined"

**Cause:** Chrome API mock not set up correctly

**Solution:**
```javascript
// In jest.setup.js or test file
global.chrome = {
  storage: {
    local: {
      get: jest.fn((keys, cb) => cb && cb({})),
      set: jest.fn(),
    },
  },
};
```

#### TypeScript Errors After Adding New Settings

**Cause:** Settings type not updated

**Solution:**
```typescript
// src/shared/types/settings.ts
export interface UserSettings {
  // ... existing settings
  yourNewSetting: string;  // Add here
}
```

#### Storage Not Persisting

**Cause:** `chrome.storage.local` not mocked correctly

**Solution:**
```javascript
// Use storage utility that handles both sync/async
const mockStorage = new Map();

global.chrome.storage.local = {
  get: jest.fn((keys, callback) => {
    const result = {};
    keys.forEach(key => {
      result[key] = mockStorage.get(key);
    });
    return callback ? callback(result) : Promise.resolve(result);
  }),
  set: jest.fn((items, callback) => {
    Object.entries(items).forEach(([k, v]) => mockStorage.set(k, v));
    return callback ? callback() : Promise.resolve();
  }),
};
```

#### API Client Tests Failing

**Cause:** Network requests not mocked

**Solution:**
```javascript
// Mock axios or your HTTP client
jest.mock('axios', () => ({
  post: jest.fn(() => Promise.resolve({ data: {} })),
}));
```

#### Component Not Re-rendering on Settings Change

**Cause:** Settings not triggering state update

**Solution:**
```typescript
// Use settingsService with change listener
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.aiProvider) {
    setProvider(changes.aiProvider.newValue);
  }
});
```

### Debugging Tips

1. **Enable debug logging:**
```typescript
// src/shared/utils/logger.ts
const DEBUG = true; // Set to true in dev
export const logger = {
  debug: DEBUG ? console.debug : () => {},
  info: console.info,
  warn: console.warn,
  error: console.error,
};
```

2. **Use Chrome DevTools:**
- Open DevTools in popup
- Check console for errors
- Use React DevTools to inspect state

3. **Test storage manually:**
```javascript
// In browser console
chrome.storage.local.get(null, console.log);
```

4. **Mock functions for debugging:**
```typescript
// Add logging to verify function calls
const originalFn = service.someMethod;
service.someMethod = jest.fn((...args) => {
  console.log('Called with:', args);
  return originalFn.apply(service, args);
});
```

5. **Check network requests:**
- Open DevTools Network tab
- Filter by "fetch" or "XHR"
- Inspect request/response payloads

## Performance Considerations

1. **Minimize re-renders:** Use `React.memo` for expensive components
2. **Debounce rapid updates:** Use debounce for slider inputs
3. **Optimize audio processing:** Use Web Audio API efficiently
4. **Lazy load large components:** Use `React.lazy` and `Suspense`
5. **Cache expensive operations:** Memoize computed values
6. **Limit storage usage:** Clean up old sessions regularly

## Code Style

Follow these conventions for consistency:

1. **TypeScript:** Strict mode enabled
2. **Naming:**
   - Components: PascalCase (`SettingsPanel`)
   - Hooks: camelCase with `use` prefix (`useSettings`)
   - Services: PascalCase (`AIResponseClient`)
   - Functions: camelCase (`generateResponse`)
   - Constants: UPPER_SNAKE_CASE (`AI_PROVIDERS`)
3. **File naming:**
   - Components: PascalCase (`SettingsPanel.tsx`)
   - Hooks: camelCase (`useSettings.ts`)
   - Services: PascalCase (`AIResponseClient.ts`)
   - Utils: kebab-case or camelCase (`logger.ts`)
4. **Imports:** Group and sort imports
5. **Comments:** Use JSDoc for public APIs
6. **Testing:** Test files next to source files in `__tests__` folders

## Contributing

When contributing:

1. Write tests for new features
2. Update documentation
3. Follow existing code style
4. Ensure all tests pass
5. Check TypeScript errors
6. Test in browser before submitting

## Additional Resources

- [React Documentation](https://react.dev)
- [TypeScript Handbook](https://www.typescriptlang.org/docs)
- [Chrome Extension Docs](https://developer.chrome.com/docs/extensions)
- [Jest Documentation](https://jestjs.io/docs)
- [React Testing Library](https://testing-library.com/react)
