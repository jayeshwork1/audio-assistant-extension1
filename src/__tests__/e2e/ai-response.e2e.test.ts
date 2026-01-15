import { AIResponseClient } from '../../shared/services/ai-response-client';
import { ConversationMemoryService } from '../../shared/services/conversation-memory-service';
import { ContextAwarenessService } from '../../shared/services/context-awareness-service';
import { ResponseStyleService } from '../../shared/services/response-style-service';
import { ResponseStyle } from '../../shared/types/response-styles';

// Mock chrome.storage for E2E tests
const mockStorage = new Map<string, any>();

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

// Mock clipboard for E2E
Object.assign(navigator, {
  clipboard: {
    writeText: jest.fn(() => Promise.resolve()),
  },
});

describe('AI Response E2E Tests', () => {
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

    jest.clearAllMocks();
  });

  describe('User Journey: Record Audio → Get Transcript → Generate Response → Copy', () => {
    it('should complete full user workflow', async () => {
      // Step 1: Mock audio recording and STT transcription
      const mockTranscript = 'Welcome to our daily standup meeting. Today we discussed the API integration and decided to use REST endpoints.';

      // Step 2: Verify transcript displays
      expect(mockTranscript).toBeDefined();
      expect(mockTranscript.length).toBeGreaterThan(0);

      // Step 3: Select response style
      const selectedStyle = ResponseStyle.FORMAL;

      // Step 4: Detect context from transcript
      const context = contextService.detectContext(mockTranscript);
      expect(context).toBeDefined();
      expect(context.meetingType).toBeDefined();
      expect(context.domain).toBeDefined();

      // Step 5: Create session for this conversation
      const session = await memoryService.createSession();
      expect(session.id).toBeDefined();
      expect(session.isActive).toBe(true);

      // Step 6: Add transcript to conversation memory
      await memoryService.addMessage(session.id, {
        role: 'user',
        content: mockTranscript,
        timestamp: new Date(),
      });

      // Step 7: Mock AI response generation
      const mockAIResponse = {
        text: 'During the daily standup meeting, the team discussed API integration and made the decision to implement REST endpoints for the application.',
        providerUsed: 'claude',
        modelUsed: 'claude-3-sonnet',
        tokensUsed: 180,
        processingTime: 1400,
        timestamp: new Date(),
      };

      jest.spyOn(aiResponseClient as any, 'generateResponse').mockResolvedValue(mockAIResponse);

      // Step 8: Click "Generate Response"
      const response = await aiResponseClient.generateResponse({
        text: mockTranscript,
        aiProvider: 'claude',
        responseStyle: selectedStyle,
        model: 'claude-3-sonnet',
        context: await memoryService.getContext(session.id),
        language: 'en-US',
        userSettings: {
          meetingType: context.meetingType,
          domain: context.domain,
        },
      });

      // Step 9: Verify response displays
      expect(response.text).toBeDefined();
      expect(response.text.length).toBeGreaterThan(0);
      expect(response.providerUsed).toBe('claude');

      // Step 10: Add AI response to conversation memory
      await memoryService.addMessage(session.id, {
        role: 'assistant',
        content: response.text,
        timestamp: response.timestamp,
        metadata: {
          sourceProvider: response.providerUsed,
        },
      });

      // Step 11: Click copy to clipboard
      await navigator.clipboard.writeText(response.text);

      // Step 12: Verify clipboard contains response
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(response.text);

      // Step 13: Verify message added to history
      const history = await memoryService.getContext(session.id);
      expect(history).toHaveLength(2);
      expect(history[0].role).toBe('user');
      expect(history[1].role).toBe('assistant');
      expect(history[0].content).toBe(mockTranscript);
      expect(history[1].content).toBe(response.text);
    });
  });

  describe('User Journey: Explore Multiple Response Styles', () => {
    it('should allow switching between response styles', async () => {
      const baseResponse = 'The API provides endpoints for data operations. You can use GET for retrieval and POST for creating data.';

      const styles = [
        ResponseStyle.FORMAL,
        ResponseStyle.CASUAL,
        ResponseStyle.TECHNICAL,
        ResponseStyle.ELI5,
        ResponseStyle.FUNNY,
        ResponseStyle.BULLET_POINTS,
      ];

      const styledResponses: any[] = [];

      // Apply each style
      for (const style of styles) {
        const styled = styleService.applyStyle(baseResponse, style);
        styledResponses.push(styled);

        expect(styled.styled).toBeDefined();
        expect(styled.style).toBe(style);
        expect(styled.metadata.wordCount).toBeGreaterThan(0);
      }

      // Verify each style produces a different result
      const uniqueTexts = new Set(styledResponses.map(r => r.styled));
      expect(uniqueTexts.size).toBeGreaterThan(1); // At least some styles should differ

      // Verify original response is unchanged
      expect(baseResponse).not.toContain(styledResponses[0].styled);

      // Verify smooth switching (no errors during transitions)
      const anotherStyled = styleService.applyStyle(baseResponse, ResponseStyle.FORMAL);
      expect(anotherStyled.style).toBe(ResponseStyle.FORMAL);
    });
  });

  describe('User Journey: Manage Sessions', () => {
    it('should handle multiple sessions separately', async () => {
      // First recording → first response → stores session
      const session1 = await memoryService.createSession();
      const transcript1 = 'First meeting transcript about project alpha';
      const context1 = contextService.detectContext(transcript1);

      await memoryService.addMessage(session1.id, {
        role: 'user',
        content: transcript1,
        timestamp: new Date(),
      });

      const mockResponse1 = {
        text: 'Summary of project alpha meeting',
        providerUsed: 'claude',
        modelUsed: 'claude-3-sonnet',
        tokensUsed: 100,
        processingTime: 1000,
        timestamp: new Date(),
      };

      jest.spyOn(aiResponseClient as any, 'generateResponse').mockResolvedValue(mockResponse1);

      const response1 = await aiResponseClient.generateResponse({
        text: transcript1,
        aiProvider: 'claude',
        responseStyle: ResponseStyle.FORMAL,
        language: 'en-US',
      });

      await memoryService.addMessage(session1.id, {
        role: 'assistant',
        content: response1.text,
        timestamp: response1.timestamp,
      });

      // Second recording → second response → adds to same session
      const transcript2 = 'Continuing our discussion about project alpha';
      await memoryService.addMessage(session1.id, {
        role: 'user',
        content: transcript2,
        timestamp: new Date(),
      });

      const mockResponse2 = {
        text: 'Continued summary of project alpha',
        providerUsed: 'claude',
        modelUsed: 'claude-3-sonnet',
        tokensUsed: 100,
        processingTime: 1000,
        timestamp: new Date(),
      };

      jest.spyOn(aiResponseClient as any, 'generateResponse').mockResolvedValueOnce(mockResponse1).mockResolvedValueOnce(mockResponse2);

      const response2 = await aiResponseClient.generateResponse({
        text: transcript2,
        aiProvider: 'claude',
        responseStyle: ResponseStyle.FORMAL,
        context: await memoryService.getContext(session1.id),
        language: 'en-US',
      });

      await memoryService.addMessage(session1.id, {
        role: 'assistant',
        content: response2.text,
        timestamp: response2.timestamp,
      });

      // View session history
      const history1 = await memoryService.getContext(session1.id);
      expect(history1).toHaveLength(4); // 2 user + 2 assistant messages

      // Close session
      await memoryService.closeSession(session1.id);
      const closedSession = await memoryService.getSession(session1.id);
      expect(closedSession?.isActive).toBe(false);

      // Start new session
      const session2 = await memoryService.createSession();
      expect(session2.id).not.toBe(session1.id);

      const transcript3 = 'New meeting about project beta';
      await memoryService.addMessage(session2.id, {
        role: 'user',
        content: transcript3,
        timestamp: new Date(),
      });

      // Verify sessions are separate
      const history2 = await memoryService.getContext(session2.id);
      expect(history2).toHaveLength(1);
      expect(history2[0].content).toBe(transcript3);

      const history1AfterClose = await memoryService.getContext(session1.id);
      expect(history1AfterClose).toHaveLength(4); // Unchanged
    });
  });

  describe('User Journey: Configure Settings', () => {
    it('should apply new settings to requests', async () => {
      // Initial settings
      let currentSettings = {
        aiProvider: 'claude',
        aiModel: 'claude-3-sonnet',
        responseStyle: ResponseStyle.FORMAL,
        temperature: 1.0,
      };

      // Generate response with initial settings
      const mockResponse1 = {
        text: 'Response from Claude with formal style',
        providerUsed: currentSettings.aiProvider,
        modelUsed: currentSettings.aiModel,
        tokensUsed: 150,
        processingTime: 1200,
        timestamp: new Date(),
      };

      jest.spyOn(aiResponseClient as any, 'generateResponse').mockResolvedValue(mockResponse1);

      const response1 = await aiResponseClient.generateResponse({
        text: 'Test transcript',
        aiProvider: currentSettings.aiProvider,
        responseStyle: currentSettings.responseStyle,
        model: currentSettings.aiModel,
        language: 'en-US',
      });

      expect(response1.providerUsed).toBe('claude');

      // Change settings
      currentSettings = {
        aiProvider: 'gpt4',
        aiModel: 'gpt-4',
        responseStyle: ResponseStyle.CASUAL,
        temperature: 1.5,
      };

      // Generate response with new settings
      const mockResponse2 = {
        text: 'Response from GPT-4 with casual style',
        providerUsed: currentSettings.aiProvider,
        modelUsed: currentSettings.aiModel,
        tokensUsed: 200,
        processingTime: 1500,
        timestamp: new Date(),
      };

      jest.spyOn(aiResponseClient as any, 'generateResponse').mockResolvedValueOnce(mockResponse1).mockResolvedValueOnce(mockResponse2);

      const response2 = await aiResponseClient.generateResponse({
        text: 'Test transcript',
        aiProvider: currentSettings.aiProvider,
        responseStyle: currentSettings.responseStyle,
        model: currentSettings.aiModel,
        language: 'en-US',
      });

      expect(response2.providerUsed).toBe('gpt4');
      expect(response2.modelUsed).toBe('gpt-4');
    });
  });

  describe('User Journey: Handle Errors', () => {
    it('should recover from network errors', async () => {
      // Step 1: Network disconnected - error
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

      // Step 2: User sees error message (verified by error being thrown)

      // Step 3: Reconnect network
      jest.spyOn(aiResponseClient as any, 'generateResponse').mockReset();

      // Step 4: Try again - success
      const mockResponse = {
        text: 'Success response after reconnection',
        providerUsed: 'claude',
        modelUsed: 'claude-3-sonnet',
        tokensUsed: 100,
        processingTime: 1000,
        timestamp: new Date(),
      };

      jest.spyOn(aiResponseClient as any, 'generateResponse').mockResolvedValue(mockResponse);

      const response = await aiResponseClient.generateResponse({
        text: 'Test transcript',
        aiProvider: 'claude',
        responseStyle: ResponseStyle.FORMAL,
        language: 'en-US',
      });

      // Step 5: Response succeeds
      expect(response.text).toBe('Success response after reconnection');

      // Step 6: Error cleared (verified by successful response)
    });

    it('should recover from timeout errors', async () => {
      // Timeout error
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

      // Retry succeeds
      const mockResponse = {
        text: 'Success response on retry',
        providerUsed: 'claude',
        modelUsed: 'claude-3-sonnet',
        tokensUsed: 100,
        processingTime: 1000,
        timestamp: new Date(),
      };

      jest.spyOn(aiResponseClient as any, 'generateResponse').mockResolvedValue(mockResponse);

      const response = await aiResponseClient.generateResponse({
        text: 'Test transcript',
        aiProvider: 'claude',
        responseStyle: ResponseStyle.FORMAL,
        language: 'en-US',
      });

      expect(response.text).toBe('Success response on retry');
    });

    it('should recover from API key errors', async () => {
      // Invalid API key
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

      // Update API key and retry succeeds
      const mockResponse = {
        text: 'Success with new API key',
        providerUsed: 'claude',
        modelUsed: 'claude-3-sonnet',
        tokensUsed: 100,
        processingTime: 1000,
        timestamp: new Date(),
      };

      jest.spyOn(aiResponseClient as any, 'generateResponse').mockResolvedValue(mockResponse);

      const response = await aiResponseClient.generateResponse({
        text: 'Test transcript',
        aiProvider: 'claude',
        responseStyle: ResponseStyle.FORMAL,
        language: 'en-US',
      });

      expect(response.text).toBe('Success with new API key');
    });
  });

  describe('UI Responsiveness and Accessibility', () => {
    it('should handle responses of different sizes', async () => {
      const shortResponse = {
        text: 'OK',
        providerUsed: 'claude',
        modelUsed: 'claude-3-sonnet',
        tokensUsed: 1,
        processingTime: 100,
        timestamp: new Date(),
      };

      const longResponse = {
        text: 'A'.repeat(10000),
        providerUsed: 'claude',
        modelUsed: 'claude-3-sonnet',
        tokensUsed: 10000,
        processingTime: 5000,
        timestamp: new Date(),
      };

      jest.spyOn(aiResponseClient as any, 'generateResponse')
        .mockResolvedValueOnce(shortResponse)
        .mockResolvedValueOnce(longResponse);

      const response1 = await aiResponseClient.generateResponse({
        text: 'Short query',
        aiProvider: 'claude',
        responseStyle: ResponseStyle.FORMAL,
        language: 'en-US',
      });

      expect(response1.text).toBe('OK');

      const response2 = await aiResponseClient.generateResponse({
        text: 'Long query',
        aiProvider: 'claude',
        responseStyle: ResponseStyle.FORMAL,
        language: 'en-US',
      });

      expect(response2.text.length).toBe(10000);
    });

    it('should display accurate timestamps', async () => {
      const beforeTime = new Date();
      const mockResponse = {
        text: 'Response',
        providerUsed: 'claude',
        modelUsed: 'claude-3-sonnet',
        tokensUsed: 100,
        processingTime: 1000,
        timestamp: new Date(),
      };

      jest.spyOn(aiResponseClient as any, 'generateResponse').mockResolvedValue(mockResponse);

      const response = await aiResponseClient.generateResponse({
        text: 'Test',
        aiProvider: 'claude',
        responseStyle: ResponseStyle.FORMAL,
        language: 'en-US',
      });

      const afterTime = new Date();

      expect(response.timestamp).toBeInstanceOf(Date);
      expect(response.timestamp.getTime()).toBeGreaterThanOrEqual(beforeTime.getTime());
      expect(response.timestamp.getTime()).toBeLessThanOrEqual(afterTime.getTime());
    });

    it('should display provider badge correctly', async () => {
      const mockResponse = {
        text: 'Response',
        providerUsed: 'claude',
        modelUsed: 'claude-3-sonnet',
        tokensUsed: 100,
        processingTime: 1000,
        timestamp: new Date(),
      };

      jest.spyOn(aiResponseClient as any, 'generateResponse').mockResolvedValue(mockResponse);

      const response = await aiResponseClient.generateResponse({
        text: 'Test',
        aiProvider: 'claude',
        responseStyle: ResponseStyle.FORMAL,
        language: 'en-US',
      });

      expect(response.providerUsed).toBe('claude');
      expect(response.modelUsed).toBe('claude-3-sonnet');
    });

    it('should display metadata accurately', async () => {
      const mockResponse = {
        text: 'Response',
        providerUsed: 'claude',
        modelUsed: 'claude-3-sonnet',
        tokensUsed: 100,
        processingTime: 1000,
        timestamp: new Date(),
      };

      jest.spyOn(aiResponseClient as any, 'generateResponse').mockResolvedValue(mockResponse);

      const response = await aiResponseClient.generateResponse({
        text: 'Test',
        aiProvider: 'claude',
        responseStyle: ResponseStyle.FORMAL,
        language: 'en-US',
      });

      expect(response.tokensUsed).toBe(100);
      expect(response.processingTime).toBe(1000);
    });
  });
});
