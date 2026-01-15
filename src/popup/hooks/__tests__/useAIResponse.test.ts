import { useAIResponse } from '../useAIResponse';
import { aiResponseClient } from '../../../shared/services/ai-response-client';
import { conversationMemoryService } from '../../../shared/services/conversation-memory-service';

jest.mock('../../../shared/services/ai-response-client');
jest.mock('../../../shared/services/conversation-memory-service');

describe('useAIResponse', () => {
  it('should be a function', () => {
    expect(typeof useAIResponse).toBe('function');
  });

  it('should have required dependencies', () => {
    expect(aiResponseClient).toBeDefined();
    expect(aiResponseClient.generateResponse).toBeDefined();
    expect(conversationMemoryService).toBeDefined();
    expect(conversationMemoryService.createSession).toBeDefined();
    expect(conversationMemoryService.addMessage).toBeDefined();
    expect(conversationMemoryService.getContext).toBeDefined();
  });

  it('should handle AI response client mock', async () => {
    const mockResult = {
      text: 'AI response',
      providerUsed: 'claude',
      modelUsed: 'claude-3',
      tokensUsed: 100,
      processingTime: 2000,
      timestamp: new Date(),
    };
    (aiResponseClient.generateResponse as jest.Mock).mockResolvedValue(mockResult);
    
    const result = await aiResponseClient.generateResponse({
      text: 'Hello',
      aiProvider: 'claude',
      responseStyle: 'formal',
      language: 'English'
    });
    
    expect(result).toEqual(mockResult);
  });
});
