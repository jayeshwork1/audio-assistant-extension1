# AI Response API Documentation

This document describes the API for AI response generation in the Enhanced Audio Assistant extension.

## Overview

The AI Response system generates intelligent responses to transcribed text using various AI providers. It supports context-aware responses, multiple response styles, and conversation memory.

## Services

### AIResponseClient

The main service for generating AI responses.

#### Class: `AIResponseClient`

```typescript
import { AIResponseClient } from '../shared/services/ai-response-client';

const client = new AIResponseClient();
```

#### Methods

##### `generateResponse(request: AIGenerationRequest): Promise<AIResponseResult>`

Generate an AI response from transcribed text.

**Parameters:**

- `request`: `AIGenerationRequest`
  - `text`: `string` - The transcribed text to generate a response for
  - `aiProvider`: `string` - AI provider to use ('claude', 'gpt4', 'gemini', 'groq')
  - `responseStyle`: `string` - Response style to apply ('formal', 'casual', 'technical', 'eli5', 'funny', 'bullet_points')
  - `model?`: `string` - Specific model to use (optional, provider default if not specified)
  - `context?`: `ConversationMessage[]` - Conversation history for context (max 10 messages)
  - `language`: `string` - Language to respond in (e.g., 'en-US')
  - `userSettings?`: `object`
    - `meetingType?`: `string` - Type of meeting detected
    - `domain?`: `string` - Domain of conversation detected

**Returns:** `Promise<AIResponseResult>`

**Example:**

```typescript
const response = await aiResponseClient.generateResponse({
  text: 'We discussed the API architecture and decided to use microservices',
  aiProvider: 'claude',
  responseStyle: 'formal',
  model: 'claude-3-sonnet',
  language: 'en-US',
  userSettings: {
    meetingType: 'meeting',
    domain: 'technical',
  },
});

console.log(response.text);
console.log(response.tokensUsed);
console.log(response.processingTime);
```

**Response Object:**

```typescript
interface AIResponseResult {
  text: string;              // Generated response text
  providerUsed: string;      // Provider that generated the response
  modelUsed: string;         // Model used
  tokensUsed: number;        // Number of tokens consumed
  processingTime: number;    // Processing time in milliseconds
  confidence?: number;       // Optional confidence score
  timestamp: Date;           // When the response was generated
}
```

#### Error Handling

The client handles various error scenarios:

| Error Type | Error Message | HTTP Status | Cause |
|------------|---------------|-------------|-------|
| Validation Error | 'Text is required for AI generation' | - | Empty or missing text |
| Validation Error | 'AI provider is required' | - | Invalid provider |
| Invalid Provider | 'Invalid API provider' | 400 | Unknown provider type |
| Invalid API Key | 'Invalid API key' | 401 | Incorrect API key |
| Rate Limit | 'Rate limit exceeded' | 429 | Too many requests |
| Backend Error | 'Backend unavailable' | 500/503 | Server error |
| Timeout | 'Request timeout (>30s)' | - | Request exceeded 30s timeout |
| Network Error | 'Backend unavailable' | - | Network connection failed |

**Timeout Behavior:**

The client has a 30-second timeout for all requests. If the backend doesn't respond within 30 seconds, a timeout error is thrown.

**Retry Logic:**

The client does not automatically retry. Implement retry logic in your application code if needed.

**Example Error Handling:**

```typescript
try {
  const response = await aiResponseClient.generateResponse(request);
  // Handle response
} catch (error: any) {
  if (error.message === 'Invalid API key') {
    // Prompt user to update API key
  } else if (error.message === 'Rate limit exceeded') {
    // Wait and retry after delay
  } else if (error.message === 'Backend unavailable') {
    // Show backend error message
  }
}
```

#### Supported Providers

| Provider | Models |
|----------|--------|
| Claude | claude-3-opus, claude-3-sonnet |
| GPT-4 | gpt-4, gpt-4-turbo |
| Gemini | gemini-pro, gemini-1.5-pro |
| Groq | mixtral-8x7b, llama3-70b |

---

### ContextAwarenessService

Detects context from conversation text to enhance AI responses.

#### Class: `ContextAwarenessService`

```typescript
import { ContextAwarenessService } from '../shared/services/context-awareness-service';

const service = new ContextAwarenessService();
```

#### Methods

##### `detectContext(text: string): DetectedContext`

Detect full context from text including meeting type, domain, formality, and urgency.

**Parameters:**

- `text`: `string` - Text to analyze

**Returns:** `DetectedContext`

**Example:**

```typescript
const text = 'In our daily standup meeting we discussed the API integration and database optimization';
const context = service.detectContext(text);

console.log(context.meetingType); // 'meeting'
console.log(context.domain);      // 'technical'
console.log(context.formality);   // 'professional'
console.log(context.urgency);     // 'medium'
console.log(context.confidence);  // 0.9
```

##### `detectMeetingType(text: string): { type: MeetingType; confidence: number }`

Detect the type of meeting from text.

**Meeting Types:**

- `meeting` - Regular meetings, standups, syncs
- `interview` - Interviews, podcasts, talk shows
- `sales` - Sales pitches, demos
- `training` - Training sessions, workshops
- `brainstorm` - Brainstorming sessions
- `casual` - Default if no specific type detected

##### `detectDomain(text: string): { domain: Domain; confidence: number }`

Detect the domain of conversation from text.

**Domains:**

- `technical` - Code, APIs, databases, algorithms
- `business` - Revenue, strategy, markets
- `legal` - Contracts, compliance, law
- `medical` - Patients, diagnoses, treatment
- `creative` - Design, art, content
- `general` - Default if no specific domain detected

##### `detectFormality(text: string): Formality`

Detect the formality level of text.

**Formality Levels:**

- `formal` - High formality (professional terms, long sentences)
- `professional` - Professional but conversational
- `casual` - Relaxed tone
- `conversational` - Very casual, lots of contractions

##### `detectUrgency(text: string): Urgency`

Detect the urgency level of text.

**Urgency Levels:**

- `high` - Contains urgent, asap, immediately keywords
- `medium` - Contains soon, today, deadline keywords
- `low` - Default if no urgency detected

##### `generateSystemPrompt(context: DetectedContext, language: string = 'English'): string`

Generate a system prompt based on detected context.

**Parameters:**

- `context`: `DetectedContext` - Detected context information
- `language`: `string` - Language for the prompt (default: 'English')

**Returns:** `string` - Generated system prompt

**Example:**

```typescript
const prompt = service.generateSystemPrompt(context, 'en-US');
console.log(prompt);
// "You are a helpful AI assistant in a meeting discussing technical topics.
// Keep your tone professional but conversational. Respond in a timely manner.
// Provide clear, concise responses. Respond in English."
```

---

### ConversationMemoryService

Manages conversation sessions and message history.

#### Class: `ConversationMemoryService`

```typescript
import { ConversationMemoryService } from '../shared/services/conversation-memory-service';

const service = new ConversationMemoryService();
```

#### Methods

##### `createSession(): Promise<ConversationSession>`

Create a new conversation session.

**Returns:** `Promise<ConversationSession>`

**Example:**

```typescript
const session = await service.createSession();
console.log(session.id);         // Unique session ID
console.log(session.isActive);   // true
console.log(session.messages);    // []
```

##### `addMessage(sessionId: string, message: ConversationMessage): Promise<void>`

Add a message to a session.

**Parameters:**

- `sessionId`: `string` - Session ID
- `message`: `ConversationMessage`
  - `role`: `'user' | 'assistant'` - Message role
  - `content`: `string` - Message content
  - `timestamp`: `Date` - When the message was created
  - `metadata?`: `object`
    - `confidence?`: `number` - Optional confidence score
    - `sourceProvider?`: `string` - Optional source provider

**Example:**

```typescript
await service.addMessage(session.id, {
  role: 'user',
  content: 'What did we discuss in the meeting?',
  timestamp: new Date(),
});

await service.addMessage(session.id, {
  role: 'assistant',
  content: 'We discussed the API architecture and microservices',
  timestamp: new Date(),
  metadata: {
    sourceProvider: 'claude',
  },
});
```

**Limits:**
- Maximum 20 messages per session (oldest messages are automatically removed)
- Maximum 10 sessions stored (oldest sessions are automatically removed)

##### `getContext(sessionId: string, maxMessages: number = 10): Promise<ConversationMessage[]>`

Get conversation context (recent messages) for a session.

**Parameters:**

- `sessionId`: `string` - Session ID
- `maxMessages`: `number` - Maximum messages to return (default: 10)

**Returns:** `Promise<ConversationMessage[]>`

**Example:**

```typescript
const context = await service.getContext(session.id, 5);
console.log(context.length);  // Most recent 5 messages
```

##### `getSession(sessionId: string): Promise<ConversationSession | null>`

Get a specific session by ID.

**Parameters:**

- `sessionId`: `string` - Session ID

**Returns:** `Promise<ConversationSession | null>`

##### `listSessions(): Promise<ConversationSession[]>`

List all conversation sessions, sorted by update time (most recent first).

**Returns:** `Promise<ConversationSession[]>` - Max 10 sessions

**Example:**

```typescript
const sessions = await service.listSessions();
console.log(sessions[0].updatedAt); // Most recent session
```

##### `closeSession(sessionId: string): Promise<void>`

Close a session (set isActive = false).

**Parameters:**

- `sessionId`: `string` - Session ID

**Example:**

```typescript
await service.closeSession(session.id);
```

##### `clearOldSessions(olderThanDays: number = 7): Promise<void>`

Clear old sessions (older than specified days).

**Parameters:**

- `olderThanDays`: `number` - Number of days (default: 7)

**Example:**

```typescript
await service.clearOldSessions(30); // Clear sessions older than 30 days
```

---

### ResponseStyleService

Apply different response styles to AI-generated text.

#### Class: `ResponseStyleService`

```typescript
import { ResponseStyleService } from '../shared/services/response-style-service';

const service = new ResponseStyleService();
```

#### Methods

##### `applyStyle(text: string, style: ResponseStyle): StyledResponse`

Apply a response style to text.

**Parameters:**

- `text`: `string` - Text to style
- `style`: `ResponseStyle` - Style to apply

**Styles:**

- `FORMAL` - Professional and formal tone
- `CASUAL` - Relaxed and friendly tone
- `TECHNICAL` - Technical language and detailed explanations
- `ELI5` - Explain Like I'm 5 - simple language
- `FUNNY` - Humorous tone
- `BULLET_POINTS` - Convert to bullet points

**Returns:** `StyledResponse`

**Example:**

```typescript
const original = 'The API provides endpoints for data operations.';
const styled = service.applyStyle(original, ResponseStyle.ELI5);

console.log(styled.styledText);
// "This API is like a menu where you can ask for data or add new data!"

console.log(styled.metadata);
// {
//   style: 'eli5',
//   wordCount: 18,
//   appliedAt: Date
// }
```

**StyledResponse Object:**

```typescript
interface StyledResponse {
  styledText: string;          // Styled version of the text
  metadata: {
    style: ResponseStyle;      // Style that was applied
    wordCount: number;          // Word count of styled text
    appliedAt: Date;           // When style was applied
  };
}
```

---

## Storage

All data is stored in `chrome.storage.local`:

| Key | Type | Description |
|-----|------|-------------|
| `ai_conversations` | `object` | Conversation sessions |
| `ai_api_key` | `string` | AI provider API key |
| `ai_provider` | `string` | Selected AI provider |
| `ai_model` | `object` | Model per provider |
| `default_response_style` | `string` | Default response style |
| `ai_temperature` | `number` | AI temperature (0.0-2.0) |
| `ai_responses_enabled` | `boolean` | Enable/disable AI responses |
| `session_cleanup_days` | `number` | Session cleanup interval |

---

## Integration Example

```typescript
import { AIResponseClient } from '../shared/services/ai-response-client';
import { ConversationMemoryService } from '../shared/services/conversation-memory-service';
import { ContextAwarenessService } from '../shared/services/context-awareness-service';
import { ResponseStyleService } from '../shared/services/response-style-service';

const aiClient = new AIResponseClient();
const memoryService = new ConversationMemoryService();
const contextService = new ContextAwarenessService();
const styleService = new ResponseStyleService();

async function processTranscript(transcript: string) {
  // 1. Detect context
  const context = contextService.detectContext(transcript);

  // 2. Create or get session
  const session = await memoryService.createSession();

  // 3. Add transcript to memory
  await memoryService.addMessage(session.id, {
    role: 'user',
    content: transcript,
    timestamp: new Date(),
  });

  // 4. Generate AI response
  const response = await aiClient.generateResponse({
    text: transcript,
    aiProvider: 'claude',
    responseStyle: 'formal',
    model: 'claude-3-sonnet',
    context: await memoryService.getContext(session.id),
    language: 'en-US',
    userSettings: {
      meetingType: context.meetingType,
      domain: context.domain,
    },
  });

  // 5. Apply style if needed
  const styled = styleService.applyStyle(response.text, ResponseStyle.CASUAL);

  // 6. Add response to memory
  await memoryService.addMessage(session.id, {
    role: 'assistant',
    content: styled.styledText,
    timestamp: new Date(),
    metadata: {
      sourceProvider: response.providerUsed,
    },
  });

  return styled.styledText;
}
```

---

## Best Practices

1. **Always handle errors gracefully** - Network issues, rate limits, and invalid API keys are common
2. **Use conversation context** - Pass previous messages for better context awareness
3. **Validate user input** - Check for empty or invalid text before sending to AI
4. **Monitor token usage** - Track tokens consumed to manage costs
5. **Implement rate limiting** - Don't overwhelm the backend with requests
6. **Clean up old sessions** - Regularly clean up to manage storage space
7. **Cache common responses** - Cache styled responses to reduce API calls
8. **Provide user feedback** - Show loading states and error messages
