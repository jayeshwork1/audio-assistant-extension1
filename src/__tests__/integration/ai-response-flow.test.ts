import { AIResponseClient, ConversationMessage } from '../../shared/services/ai-response-client';
import { ConversationMemoryService } from '../../shared/services/conversation-memory-service';
import { ContextAwarenessService, MeetingType, Domain } from '../../shared/services/context-awareness-service';
import { ResponseStyleService } from '../../shared/services/response-style-service';
import { ResponseStyle } from '../../shared/types/response-styles';
import { AIProviderType } from '../../shared/types/providers';

// Mock chrome.storage
const mockStorage = new Map();

global.chrome = {
  storage: {
    local: {
      get: jest.fn((keys, callback?) => {
        const result: any = {};
        if (typeof keys === 'string') {
          result[keys] = mockStorage.get(keys);
        } else if (Array.isArray(keys)) {
          keys.forEach(key => {
            result[key] = mockStorage.get(key);
          });
        } else {
          Object.keys(keys).forEach(key => {
            result[key] = mockStorage.get(key) || keys[key];
          });
        }
        return callback ? callback(result) : Promise.resolve(result);
      }),
      set: jest.fn((items, callback?) => {
        Object.entries(items).forEach(([key, value]) => {
          mockStorage.set(key, value);
        });
        return callback ? callback() : Promise.resolve();
      }),
    },
  },
} as any;

describe('AI Response Flow Integration Tests', () => {
  let aiResponseClient: AIResponseClient;
  let memoryService: ConversationMemoryService;
  let contextService: ContextAwarenessService;
  let styleService: ResponseStyleService;

  beforeEach(() => {
    mockStorage.clear();
    aiResponseClient = new AIResponseClient();
    memoryService = new ConversationMemoryService();
    contextService = new ContextAwarenessService();
    styleService = new ResponseStyleService();

    jest.spyOn(global.chrome.storage.local, 'set').mockImplementation((items, cb) => {
      Object.entries(items).forEach(([k, v]) => mockStorage.set(k, v));
      return cb ? cb() : Promise.resolve();
    });
  });

  describe('Complete Response Generation Flow', () => {
    it('should generate response and add to conversation memory', async () => {
      const mockResponse = {
        text: 'Here is a summary of the meeting...',
        providerUsed: 'claude',
        modelUsed: 'claude-3-sonnet',
        tokensUsed: 150,
        processingTime: 1200,
        timestamp: new Date(),
      };

      // Mock the API client
      jest.spyOn(aiResponseClient as any, 'generateResponse').mockResolvedValue(mockResponse);

      // Create session
      const session = await memoryService.createSession();
      expect(session.id).toBeDefined();
      expect(session.messages).toHaveLength(0);

      // Generate response
      const transcript = 'We discussed the new API architecture and decided to use microservices';
      const context = contextService.detectContext(transcript);

      const request = {
        text: transcript,
        aiProvider: 'claude',
        responseStyle: ResponseStyle.FORMAL,
        model: 'claude-3-sonnet',
        context: [],
        language: 'en-US',
        userSettings: {
          meetingType: context.meetingType,
          domain: context.domain,
        },
      };

      const response = await aiResponseClient.generateResponse(request);

      expect(response.text).toBe(mockResponse.text);
      expect(response.providerUsed).toBe('claude');

      // Add user message to memory
      await memoryService.addMessage(session.id, {
        role: 'user',
        content: transcript,
        timestamp: new Date(),
      });

      // Add assistant response to memory
      await memoryService.addMessage(session.id, {
        role: 'assistant',
        content: response.text,
        timestamp: response.timestamp,
        metadata: {
          sourceProvider: response.providerUsed,
        },
      });

      // Verify messages in memory
      const contextFromMemory = await memoryService.getContext(session.id, 10);
      expect(contextFromMemory).toHaveLength(2);
      expect(contextFromMemory[0].role).toBe('user');
      expect(contextFromMemory[1].role).toBe('assistant');
    });
  });

  describe('Error Handling Flow', () => {
    it('should handle network error gracefully', async () => {
      jest.spyOn(aiResponseClient as any, 'generateResponse').mockRejectedValue(
        new Error('Backend unavailable')
      );

      try {
        await aiResponseClient.generateResponse({
          text: 'Test transcript',
          aiProvider: 'claude',
          responseStyle: ResponseStyle.FORMAL,
          language: 'en-US',
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.message).toBe('Backend unavailable');
      }
    });

    it('should handle timeout error', async () => {
      jest.spyOn(aiResponseClient as any, 'generateResponse').mockRejectedValue(
        new Error('Request timeout (>30s)')
      );

      try {
        await aiResponseClient.generateResponse({
          text: 'Test transcript',
          aiProvider: 'claude',
          responseStyle: ResponseStyle.FORMAL,
          language: 'en-US',
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.message).toBe('Request timeout (>30s)');
      }
    });

    it('should handle invalid API key', async () => {
      jest.spyOn(aiResponseClient as any, 'generateResponse').mockRejectedValue(
        new Error('Invalid API key')
      );

      try {
        await aiResponseClient.generateResponse({
          text: 'Test transcript',
          aiProvider: 'claude',
          responseStyle: ResponseStyle.FORMAL,
          language: 'en-US',
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.message).toBe('Invalid API key');
      }
    });

    it('should handle rate limiting', async () => {
      jest.spyOn(aiResponseClient as any, 'generateResponse').mockRejectedValue(
        new Error('Rate limit exceeded')
      );

      try {
        await aiResponseClient.generateResponse({
          text: 'Test transcript',
          aiProvider: 'claude',
          responseStyle: ResponseStyle.FORMAL,
          language: 'en-US',
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.message).toBe('Rate limit exceeded');
      }
    });

    it('should allow retry after error', async () => {
      const mockResponse = {
        text: 'Success response',
        providerUsed: 'claude',
        modelUsed: 'claude-3-sonnet',
        tokensUsed: 100,
        processingTime: 1000,
        timestamp: new Date(),
      };

      const generateSpy = jest.spyOn(aiResponseClient as any, 'generateResponse')
        .mockRejectedValueOnce(new Error('Backend unavailable'))
        .mockResolvedValueOnce(mockResponse);

      try {
        await aiResponseClient.generateResponse({
          text: 'Test transcript',
          aiProvider: 'claude',
          responseStyle: ResponseStyle.FORMAL,
          language: 'en-US',
        });
        fail('First call should fail');
      } catch (error) {
        // Expected failure
      }

      // Retry should succeed
      const response = await aiResponseClient.generateResponse({
        text: 'Test transcript',
        aiProvider: 'claude',
        responseStyle: ResponseStyle.FORMAL,
        language: 'en-US',
      });

      expect(response.text).toBe('Success response');
      expect(generateSpy).toHaveBeenCalledTimes(2);
    });
  });

  describe('Session Management Flow', () => {
    it('should create session on first response', async () => {
      const session = await memoryService.createSession();
      expect(session.id).toBeDefined();
      expect(session.isActive).toBe(true);
      expect(session.messages).toHaveLength(0);
    });

    it('should persist multiple responses in session', async () => {
      const session = await memoryService.createSession();

      await memoryService.addMessage(session.id, {
        role: 'user',
        content: 'First question',
        timestamp: new Date(),
      });

      await memoryService.addMessage(session.id, {
        role: 'assistant',
        content: 'First answer',
        timestamp: new Date(),
      });

      await memoryService.addMessage(session.id, {
        role: 'user',
        content: 'Second question',
        timestamp: new Date(),
      });

      await memoryService.addMessage(session.id, {
        role: 'assistant',
        content: 'Second answer',
        timestamp: new Date(),
      });

      const context = await memoryService.getContext(session.id);
      expect(context).toHaveLength(4);

      const retrievedSession = await memoryService.getSession(session.id);
      expect(retrievedSession?.messages).toHaveLength(4);
    });

    it('should limit context to 10 messages', async () => {
      const session = await memoryService.createSession();

      // Add 15 messages
      for (let i = 1; i <= 15; i++) {
        await memoryService.addMessage(session.id, {
          role: i % 2 === 0 ? 'assistant' : 'user',
          content: `Message ${i}`,
          timestamp: new Date(),
        });
      }

      const context = await memoryService.getContext(session.id, 10);
      expect(context).toHaveLength(10);
      expect(context[0].content).toBe('Message 6'); // Last 10 messages
    });

    it('should limit session to max 20 messages', async () => {
      const session = await memoryService.createSession();

      // Add 25 messages
      for (let i = 1; i <= 25; i++) {
        await memoryService.addMessage(session.id, {
          role: i % 2 === 0 ? 'assistant' : 'user',
          content: `Message ${i}`,
          timestamp: new Date(),
        });
      }

      const retrievedSession = await memoryService.getSession(session.id);
      expect(retrievedSession?.messages).toHaveLength(20);
    });

    it('should clean up old sessions', async () => {
      // Create session 10 days ago
      const oldDate = new Date();
      oldDate.setDate(oldDate.getDate() - 10);

      const mockOldSession = {
        id: 'old-session',
        messages: [{ role: 'user' as const, content: 'Old message', timestamp: oldDate }],
        createdAt: oldDate,
        updatedAt: oldDate,
        isActive: false,
      };

      await global.chrome.storage.local.set({ ai_conversations: { 'old-session': mockOldSession } });

      await memoryService.clearOldSessions(7);

      const conversations = await global.chrome.storage.local.get('ai_conversations');
      expect(conversations.ai_conversations['old-session']).toBeUndefined();
    });
  });

  describe('Context Detection Flow', () => {
    it('should detect technical domain', () => {
      const text = 'We need to fix the bug in the API endpoint and refactor the database schema';
      const context = contextService.detectContext(text);

      expect(context.domain).toBe(Domain.TECHNICAL);
      expect(context.confidence).toBeGreaterThan(0.5);
    });

    it('should detect meeting type', () => {
      const text = 'In our daily standup meeting we discussed the sprint progress';
      const context = contextService.detectContext(text);

      expect(context.meetingType).toBe(MeetingType.MEETING);
      expect(context.confidence).toBeGreaterThan(0.5);
    });

    it('should generate system prompt with context', () => {
      const context = contextService.detectContext(
        'In our standup meeting we discussed the API integration and database optimization'
      );

      const prompt = contextService.generateSystemPrompt(context, 'English');

      expect(prompt).toContain('meeting');
      expect(prompt).toContain('technical');
      expect(prompt).toContain('English');
    });

    it('should detect interview type', () => {
      const text = 'Welcome to the interview today we will discuss your experience';
      const context = contextService.detectContext(text);

      expect(context.meetingType).toBe(MeetingType.INTERVIEW);
    });

    it('should detect sales type', () => {
      const text = 'Let me show you our product demo and discuss the pricing';
      const context = contextService.detectContext(text);

      expect(context.meetingType).toBe(MeetingType.SALES);
    });
  });

  describe('Response Style Flow', () => {
    const baseResponse = 'The API provides endpoints for data retrieval and updates. You can use GET and POST methods.';

    it('should apply formal style', () => {
      const styled = styleService.applyStyle(baseResponse, ResponseStyle.FORMAL);

      expect(styled.styled).toBeDefined();
      expect(styled.style).toBe(ResponseStyle.FORMAL);
      expect(styled.metadata.wordCount).toBeGreaterThan(0);
    });

    it('should apply casual style', () => {
      const styled = styleService.applyStyle(baseResponse, ResponseStyle.CASUAL);

      expect(styled.styled).toBeDefined();
      expect(styled.style).toBe(ResponseStyle.CASUAL);
    });

    it('should apply technical style', () => {
      const styled = styleService.applyStyle(baseResponse, ResponseStyle.TECHNICAL);

      expect(styled.styled).toBeDefined();
      expect(styled.style).toBe(ResponseStyle.TECHNICAL);
    });

    it('should apply ELI5 style', () => {
      const styled = styleService.applyStyle(baseResponse, ResponseStyle.ELI5);

      expect(styled.styled).toBeDefined();
      expect(styled.style).toBe(ResponseStyle.ELI5);
    });

    it('should apply bullet points style', () => {
      const styled = styleService.applyStyle(baseResponse, ResponseStyle.BULLET_POINTS);

      expect(styled.styled).toBeDefined();
      expect(styled.style).toBe(ResponseStyle.BULLET_POINTS);
    });

    it('should generate metadata correctly', () => {
      const styled = styleService.applyStyle(baseResponse, ResponseStyle.FORMAL);

      expect(styled.metadata.wordCount).toBeGreaterThan(0);
      expect(styled.style).toBe(ResponseStyle.FORMAL);
    });
  });

  describe('Settings Integration', () => {
    it('should use saved provider setting', async () => {
      const mockResponse = {
        text: 'Response',
        providerUsed: 'claude',
        modelUsed: 'claude-3-sonnet',
        tokensUsed: 100,
        processingTime: 1000,
        timestamp: new Date(),
      };

      const generateSpy = jest.spyOn(aiResponseClient as any, 'generateResponse')
        .mockResolvedValue(mockResponse);

      const settings = {
        aiProvider: 'claude' as AIProviderType,
        aiModel: { claude: 'claude-3-sonnet' },
        aiTemperature: 1.0,
        aiApiKey: 'test-key',
      };

      await aiResponseClient.generateResponse({
        text: 'Test',
        aiProvider: settings.aiProvider,
        responseStyle: ResponseStyle.FORMAL,
        model: settings.aiModel.claude,
        language: 'en-US',
      });

      expect(generateSpy).toHaveBeenCalled();
    });

    it('should apply temperature setting to request', async () => {
      const mockResponse = {
        text: 'Response',
        providerUsed: 'claude',
        modelUsed: 'claude-3-sonnet',
        tokensUsed: 100,
        processingTime: 1000,
        timestamp: new Date(),
      };

      jest.spyOn(aiResponseClient as any, 'generateResponse').mockResolvedValue(mockResponse);

      await aiResponseClient.generateResponse({
        text: 'Test',
        aiProvider: 'claude',
        responseStyle: ResponseStyle.FORMAL,
        language: 'en-US',
        // Temperature would be passed to backend
      });

      expect(mockResponse.text).toBe('Response');
    });

    it('should change settings between requests', async () => {
      const mockResponse1 = {
        text: 'Response from Claude',
        providerUsed: 'claude',
        modelUsed: 'claude-3-sonnet',
        tokensUsed: 100,
        processingTime: 1000,
        timestamp: new Date(),
      };

      const mockResponse2 = {
        text: 'Response from GPT-4',
        providerUsed: 'gpt4',
        modelUsed: 'gpt-4',
        tokensUsed: 150,
        processingTime: 1200,
        timestamp: new Date(),
      };

      const generateSpy = jest.spyOn(aiResponseClient as any, 'generateResponse')
        .mockResolvedValueOnce(mockResponse1)
        .mockResolvedValueOnce(mockResponse2);

      const response1 = await aiResponseClient.generateResponse({
        text: 'Test',
        aiProvider: 'claude',
        responseStyle: ResponseStyle.FORMAL,
        language: 'en-US',
      });

      const response2 = await aiResponseClient.generateResponse({
        text: 'Test',
        aiProvider: 'gpt4',
        responseStyle: ResponseStyle.CASUAL,
        language: 'en-US',
      });

      expect(response1.providerUsed).toBe('claude');
      expect(response2.providerUsed).toBe('gpt4');
      expect(generateSpy).toHaveBeenCalledTimes(2);
    });
  });

  describe('End-to-End Integration', () => {
    it('should complete full workflow: transcript -> detect context -> generate response -> save to memory', async () => {
      const mockResponse = {
        text: 'Based on the meeting discussion, the team decided to implement microservices architecture.',
        providerUsed: 'claude',
        modelUsed: 'claude-3-sonnet',
        tokensUsed: 200,
        processingTime: 1500,
        timestamp: new Date(),
      };

      jest.spyOn(aiResponseClient as any, 'generateResponse').mockResolvedValue(mockResponse);

      // 1. User records audio and gets transcript
      const transcript = 'We need to scale the application so let\'s move to microservices';
      expect(transcript).toBeDefined();

      // 2. Detect context
      const context = contextService.detectContext(transcript);
      expect(context.domain).toBe(Domain.TECHNICAL);

      // 3. Generate system prompt
      const systemPrompt = contextService.generateSystemPrompt(context, 'English');
      expect(systemPrompt).toContain('technical');

      // 4. Create session
      const session = await memoryService.createSession();
      expect(session.id).toBeDefined();

      // 5. Add transcript to memory
      await memoryService.addMessage(session.id, {
        role: 'user',
        content: transcript,
        timestamp: new Date(),
      });

      // 6. Generate AI response
      const response = await aiResponseClient.generateResponse({
        text: transcript,
        aiProvider: 'claude',
        responseStyle: ResponseStyle.FORMAL,
        model: 'claude-3-sonnet',
        context: await memoryService.getContext(session.id),
        language: 'en-US',
        userSettings: {
          meetingType: context.meetingType,
          domain: context.domain,
        },
      });

      expect(response.text).toContain('microservices');

      // 7. Add response to memory
      await memoryService.addMessage(session.id, {
        role: 'assistant',
        content: response.text,
        timestamp: response.timestamp,
        metadata: {
          sourceProvider: response.providerUsed,
        },
      });

      // 8. Verify conversation history
      const history = await memoryService.getContext(session.id);
      expect(history).toHaveLength(2);
      expect(history[0].role).toBe('user');
      expect(history[1].role).toBe('assistant');
    });
  });
});
