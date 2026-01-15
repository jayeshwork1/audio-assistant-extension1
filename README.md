# Enhanced Audio Assistant Extension

Chrome Extension for capturing and transcribing microphone and tab audio using AI with intelligent response generation.

## Features

### Core Features
- **Multi-Source Audio Capture**: Record microphone, browser tab audio, or both mixed.
- **AI Transcription**: Support for Groq, OpenAI, Claude, and more.
- **Provider Agnostic**: Switch between different STT and AI providers.
- **Real-time Visualization**: Monitor audio levels for each source.

### AI Response Features (Task 4)
- **Intelligent Response Generation**: Generate AI responses to transcribed text
- **Multiple AI Providers**: Support for Claude, GPT-4, Gemini, and Groq
- **6 Response Styles**: Formal, Casual, Technical, ELI5, Funny, Bullet Points
- **Context Awareness**: Automatic detection of meeting type and conversation domain
- **Conversation Memory**: Maintains conversation history across multiple responses
- **Style Switching**: Apply different styles to the same response
- **Configurable Settings**: Customize AI provider, model, temperature, and cleanup

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```

2. Build the extension:
   ```bash
   npm run build
   ```

3. Load in Chrome:
   - Open `chrome://extensions`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the `dist` folder in this project

## Development
Run in watch mode:
```bash
npm run dev
```

Run tests:
```bash
npm test
```

## Usage

### Recording Audio
1. Click "Start Recording" in the popup
2. Select audio source: Microphone, Tab, or Mixed
3. Speak or play audio in the browser tab
4. Real-time transcription will appear
5. Click "Stop Recording" when done

### Getting AI Responses
1. After recording, select the transcribed text
2. Choose a response style (Formal, Casual, etc.)
3. Click "Generate Response"
4. AI will analyze context and generate a response
5. Apply different styles to the same response
6. Copy response to clipboard

### Settings Configuration

#### AI Settings
- **Enable/Disable AI Responses**: Toggle AI response generation
- **AI Provider**: Select from Claude, GPT-4, Gemini, or Groq
- **Model**: Choose specific model for each provider
- **API Key**: Securely store your AI provider API key
- **Temperature**: Adjust creativity (0.0 = focused, 2.0 = creative)
- **Default Style**: Set your preferred response style
- **Session Cleanup**: Auto-clean old sessions (1/7/30 days or never)

#### Audio Settings
- **Gain Controls**: Adjust microphone and tab audio levels
- **Audio Mode**: Mic-only, Tab-only, or Mixed

#### Transcription Settings
- **Language**: Select from 50+ supported languages
- **STT Provider**: Browser, Groq, Whisper.cpp, OpenAI, or Claude
- **Cloud STT**: Enable backend-based transcription
- **Auto-save**: Automatically save transcripts

## Supported Sources
- System Microphone
- Browser Tab Audio (YouTube, Spotify, Zoom web, etc.)

## AI Providers

| Provider | Models | Features |
|-----------|--------|----------|
| Claude (Anthropic) | claude-3-opus, claude-3-sonnet | Excellent reasoning, long context |
| GPT-4 (OpenAI) | gpt-4, gpt-4-turbo | Highly capable, technical strength |
| Gemini (Google) | gemini-pro, gemini-1.5-pro | Fast, creative, Google integration |
| Groq | llama3-70b, mixtral-8x7b | Very fast, free tier available |

## Response Styles

| Style | Best For | Description |
|-------|----------|-------------|
| Formal | Business meetings, reports | Professional and polished tone |
| Casual | Informal conversations | Relaxed and friendly |
| Technical | Engineering, code reviews | Detailed technical explanations |
| ELI5 | Learning, complex topics | Simple language with analogies |
| Funny | Lightening the mood | Humorous and entertaining |
| Bullet Points | Summaries, action items | Organized and easy to scan |

## Context Awareness

The extension automatically detects:
- **Meeting Type**: Meeting, Interview, Sales, Training, Brainstorm, Casual
- **Domain**: Technical, Business, Legal, Medical, Creative, General
- **Formality**: Formal, Professional, Casual, Conversational
- **Urgency**: High, Medium, Low

This context is used to generate more appropriate responses.

## Architecture

### Tech Stack
- **React 18**: Frontend UI (Popup)
- **TypeScript**: Type-safe development
- **Web Audio API**: Audio mixing and processing
- **Manifest v3**: Modern extension architecture
- **Webpack**: Bundling and build pipeline

### Project Structure
```
src/
├── background/          # Service worker
├── content/             # Tab audio capture script
├── popup/               # React app (UI)
│   ├── components/      # UI components
│   └── hooks/          # Custom React hooks
├── shared/              # Shared code
│   ├── services/        # Business logic
│   ├── types/           # TypeScript types
│   └── utils/           # Utilities
└── __tests__/           # Integration & E2E tests
```

### Key Services
- **AudioCaptureService**: Web Audio API wrapper
- **TranscriptionClient**: STT provider client
- **AIResponseClient**: AI response generation
- **ConversationMemoryService**: Session management
- **ContextAwarenessService**: Context detection
- **ResponseStyleService**: Style application

## Documentation

- [AI Response API Documentation](docs/AI_RESPONSE_API.md) - Complete API reference
- [Settings Guide](docs/SETTINGS.md) - All settings explained
- [Developer Guide](docs/DEVELOPER.md) - Architecture and contributing

## API Key Setup

### Claude (Anthropic)
1. Go to https://console.anthropic.com/
2. Create API key
3. Add to extension settings

### OpenAI (GPT-4)
1. Go to https://platform.openai.com/api-keys
2. Create API key
3. Add to extension settings

### Google (Gemini)
1. Go to https://makersuite.google.com/app/apikey
2. Create API key
3. Add to extension settings

### Groq
1. Go to https://console.groq.com/keys
2. Create API key
3. Add to extension settings

**Note**: API keys are stored securely in `chrome.storage.local` and never sent to any third-party servers except your chosen AI provider.

## Session Management

- **Auto-creation**: Session created on first response
- **Message limit**: Maximum 20 messages per session
- **Session limit**: Maximum 10 sessions stored
- **Context included**: Last 10 messages sent with each request
- **Auto-cleanup**: Old sessions automatically removed based on settings

## Troubleshooting

### AI Responses Not Working
1. Verify API key is set and valid
2. Check AI provider is selected
3. Ensure AI responses are enabled in settings
4. Check network connection
5. Verify backend is running (if using backend)

### Transcription Quality Poor
1. Try a different STT provider
2. Check audio gain settings
3. Ensure clear audio input
4. Verify language setting matches spoken language

### Storage Issues
1. Reduce session cleanup days
2. Manually clear old sessions
3. Check browser storage permissions

## Testing

The project includes comprehensive tests:
- **Unit Tests**: Service and component tests
- **Integration Tests**: End-to-end workflow tests
- **E2E Tests**: Full user journey tests

Run tests:
```bash
npm test                    # Run all tests
npm run test:coverage       # Run with coverage
npm run test:watch         # Watch mode
```

## Performance

- **Fast response times**: Groq provides sub-second responses
- **Efficient audio**: Web Audio API for real-time processing
- **Minimal storage**: Automatic cleanup of old sessions
- **Optimized rendering**: React memo and lazy loading

## Security

- **API keys stored securely**: Never logged or exposed
- **No third-party tracking**: Only communicates with chosen providers
- **Input validation**: All inputs validated
- **Manifest v3**: Follows security best practices

## Browser Compatibility

- **Chrome**: Primary support (latest version)
- **Edge**: Chromium-based (latest version)
- **Brave**: Chromium-based (latest version)

**Note**: Firefox support is not currently available due to Web Audio API differences.

## License

See LICENSE file for details.

## Contributing

Contributions are welcome! Please see [Developer Guide](docs/DEVELOPER.md) for guidelines.

## Support

For issues and questions:
1. Check [Documentation](docs/)
2. Search existing issues
3. Create a new issue with details

## Roadmap

- [ ] Firefox support
- [ ] More AI providers
- [ ] Advanced style customization
- [ ] Voice synthesis (text-to-speech)
- [ ] Export conversations
- [ ] Cloud sync across devices
