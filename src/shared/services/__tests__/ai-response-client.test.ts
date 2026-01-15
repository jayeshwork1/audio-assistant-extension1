import { aiResponseClient, AIGenerationRequest, AIResponseResult } from '../ai-response-client';
import { apiClient } from '../api-service';

jest.mock('../api-service');

describe('AIResponseClient', () => {
  const validRequest: AIGenerationRequest = {
    text: 'What is the weather like today?',
    aiProvider: 'claude',
    responseStyle: 'casual',
    model: 'claude-3-sonnet',
    context: [
      {
        role: 'user',
        content: 'Hello',
        timestamp: new Date('2024-01-01T10:00:00Z'),
      },
    ],
    language: 'en-US',
    userSettings: {
      meetingType: 'meeting',
      domain: 'technical',
    },
  };

  const mockResponse: AIResponseResult = {
    text: 'The weather today is sunny with a high of 75°F.',
    providerUsed: 'claude',
    modelUsed: 'claude-3-sonnet',
    tokensUsed: 45,
    processingTime: 1200,
    confidence: 0.92,
    timestamp: new Date('2024-01-01T10:00:01Z'),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (apiClient.post as jest.Mock).mockResolvedValue(mockResponse);
  });

  describe('generateResponse', () => {
    it('should successfully send and receive AI response', async () => {
      const result = await aiResponseClient.generateResponse(validRequest);

      expect(result).toEqual(expect.objectContaining({
        text: mockResponse.text,
        providerUsed: mockResponse.providerUsed,
        modelUsed: mockResponse.modelUsed,
        tokensUsed: mockResponse.tokensUsed,
        processingTime: mockResponse.processingTime,
      }));

      expect(apiClient.post).toHaveBeenCalledWith(
        '/api/generate-response',
        validRequest,
        expect.objectContaining({
          timeout: 30000,
        })
      );
    });

    it('should handle response with string timestamp', async () => {
      const responseWithStringTimestamp = {
        ...mockResponse,
        timestamp: '2024-01-01T10:00:01.000Z' as any,
      };

      (apiClient.post as jest.Mock).mockResolvedValue(responseWithStringTimestamp);

      const result = await aiResponseClient.generateResponse(validRequest);

      expect(result.timestamp).toBeInstanceOf(Date);
      expect(result.timestamp.toISOString()).toBe('2024-01-01T10:00:01.000Z');
    });

    it('should truncate context to max 10 messages', async () => {
      const requestWithLongContext = {
        ...validRequest,
        context: Array(15).fill(null).map((_, i) => ({
          role: (i % 2 === 0 ? 'user' : 'assistant') as 'user' | 'assistant',
          content: `Message ${i}`,
          timestamp: new Date(),
        })),
      };

      await aiResponseClient.generateResponse(requestWithLongContext);

      const callArgs = (apiClient.post as jest.Mock).mock.calls[0];
      const sentRequest = callArgs[1];
      expect(sentRequest.context.length).toBe(10);
      expect(sentRequest.context[0].content).toBe('Message 5'); // First 5 messages should be trimmed
    });

    it('should validate required fields', async () => {
      const invalidRequests = [
        { ...validRequest, text: '' },
        { ...validRequest, aiProvider: '' },
        { ...validRequest, responseStyle: '' },
      ];

      for (const request of invalidRequests) {
        await expect(aiResponseClient.generateResponse(request))
          .rejects.toThrow();
      }

      expect(apiClient.post).not.toHaveBeenCalled();
    });

    it('should validate AI provider', async () => {
      const invalidProviderRequest = {
        ...validRequest,
        aiProvider: 'invalid-provider',
      };

      await expect(aiResponseClient.generateResponse(invalidProviderRequest))
        .rejects.toThrow('Invalid AI provider. Must be one of: claude, gpt4, gemini, groq');

      expect(apiClient.post).not.toHaveBeenCalled();
    });

    it('should handle invalid response format', async () => {
      const invalidResponses = [
        {},
        { text: 'response' }, // missing required fields
        {
          text: 'response',
          providerUsed: 'claude',
          modelUsed: 'model',
          tokensUsed: 10,
          // missing processingTime
        },
      ];

      for (const response of invalidResponses) {
        jest.clearAllMocks();
        (apiClient.post as jest.Mock).mockResolvedValue(response);

        await expect(aiResponseClient.generateResponse(validRequest))
          .rejects.toThrow('Invalid response format from AI backend');
      }
    });
  });

  describe('error handling', () => {
    it('should handle 400 error (Invalid AI provider)', async () => {
      (apiClient.post as jest.Mock).mockRejectedValue({
        response: { status: 400, data: { message: 'Invalid provider' } },
      });

      await expect(aiResponseClient.generateResponse(validRequest))
        .rejects.toThrow('Invalid AI provider');
    });

    it('should handle 401 error (Invalid API key)', async () => {
      (apiClient.post as jest.Mock).mockRejectedValue({
        response: { status: 401, data: { message: 'Unauthorized' } },
  });

      await expect(aiResponseClient.generateResponse(validRequest))
        .rejects.toThrow('Invalid API key');
    });

    it('should handle 429 error (Rate limit exceeded)', async () => {
      (apiClient.post as jest.Mock).mockRejectedValue({
        response: { status: 429, data: { message: 'Rate limit exceeded' } },
      });

      await expect(aiResponseClient.generateResponse(validRequest))
        .rejects.toThrow('Rate limit exceeded');
    });

    it('should handle 500 error (Backend unavailable)', async () => {
      (apiClient.post as jest.Mock).mockRejectedValue({
        response: { status: 500, data: { message: 'Server error' } },
      });

      await expect(aiResponseClient.generateResponse(validRequest))
        .rejects.toThrow('Backend unavailable');
    });

    it('should handle timeout error', async () => {
      (apiClient.post as jest.Mock).mockRejectedValue({
        code: 'ECONNABORTED',
        message: 'timeout of 30000ms exceeded',
      });

      await expect(aiResponseClient.generateResponse(validRequest))
        .rejects.toThrow('Request timeout (>30s)');
    });

    it('should handle network error', async () => {
      (apiClient.post as jest.Mock).mockRejectedValue({
        code: 'ERR_NETWORK',
        message: 'Network Error',
      });

      await expect(aiResponseClient.generateResponse(validRequest))
        .rejects.toThrow('Backend unavailable');
    });

    it('should handle generic error', async () => {
      (apiClient.post as jest.Mock).mockRejectedValue({
        message: 'Some error',
      });

      await expect(aiResponseClient.generateResponse(validRequest))
        .rejects.toThrow('AI response generation failed');
    });

    it('should use fallback message for generic error without message', async () => {
      (apiClient.post as jest.Mock).mockRejectedValue({});

      await expect(aiResponseClient.generateResponse(validRequest))
        .rejects.toThrow('AI response generation failed');
    });
  });
});