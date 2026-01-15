import { apiClient } from './api-service';
import { API_ENDPOINTS } from '../utils/constants';
import { logger } from '../utils/logger';

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  metadata?: {
    confidence?: number;
    sourceProvider?: string;
  };
}

export interface AIGenerationRequest {
  text: string;
  aiProvider: string;
  responseStyle: string;
  model?: string;
  context?: ConversationMessage[];
  language: string;
  userSettings?: {
    meetingType?: string;
    domain?: string;
  };
}

export interface AIResponseResult {
  text: string;
  providerUsed: string;
  modelUsed: string;
  tokensUsed: number;
  processingTime: number;
  confidence?: number;
  timestamp: Date;
}

/**
 * AI Response Client for generating AI responses from transcribed text
 * Sends text to backend AI endpoint for processing
 */
export class AIResponseClient {
  /**
   * Generate AI response from transcribed text
   * @param request - The AI generation request with all parameters
   * @returns AI-generated response result
   */
  async generateResponse(request: AIGenerationRequest): Promise<AIResponseResult> {
    this.validateRequest(request);

    logger.info('Generating AI response', {
      provider: request.aiProvider,
      model: request.model,
      textLength: request.text.length,
      hasContext: !!request.context && request.context.length > 0,
    });

    try {
      const startTime = Date.now();
      const response = await apiClient.post<AIResponseResult>(
        API_ENDPOINTS.GENERATE_RESPONSE,
        request,
        {
          timeout: 30000, // 30 seconds as specified
        }
      );
      const endTime = Date.now();

      // Validate the response has required fields
      if (!this.isValidResponse(response)) {
        throw new Error('Invalid response format from AI backend');
      }

      // Convert timestamp string to Date object if it's a string
      const result: AIResponseResult = {
        ...response,
        timestamp: response.timestamp instanceof Date ? response.timestamp : new Date(response.timestamp),
      };

      logger.info('AI response generated successfully', {
        provider: result.providerUsed,
        model: result.modelUsed,
        tokensUsed: result.tokensUsed,
        processingTime: result.processingTime,
        actualProcessingTime: endTime - startTime,
      });

      return result;
    } catch (error: any) {
      logger.error('AI response generation failed', error);
      throw this.handleError(error);
    }
  }

  /**
   * Validate the AI generation request before sending
   * @param request - The request to validate
   * @throws Error if validation fails
   */
  private validateRequest(request: AIGenerationRequest): void {
    if (!request.text || request.text.trim().length === 0) {
      throw new Error('Text is required for AI generation');
    }

    if (!request.aiProvider || request.aiProvider.trim().length === 0) {
      throw new Error('AI provider is required');
    }

    if (!request.responseStyle || request.responseStyle.trim().length === 0) {
      throw new Error('Response style is required');
    }

    // Validate provider is one of the supported types
    const validProviders = ['claude', 'gpt4', 'gemini', 'groq'];
    if (!validProviders.includes(request.aiProvider)) {
      throw new Error(`Invalid AI provider. Must be one of: ${validProviders.join(', ')}`);
    }

    // Limit context to max 10 messages as specified
    if (request.context && request.context.length > 10) {
      logger.warn('Context exceeds maximum of 10 messages, truncating', {
        originalLength: request.context.length,
      });
      request.context = request.context.slice(-10);
    }
  }

  /**
   * Validate that the response has all required fields
   * @param response - The response to validate
   * @returns true if response is valid
   */
  private isValidResponse(response: any): response is AIResponseResult {
    return (
      response &&
      typeof response.text === 'string' &&
      response.text.length > 0 &&
      typeof response.providerUsed === 'string' &&
      typeof response.modelUsed === 'string' &&
      typeof response.tokensUsed === 'number' &&
      typeof response.processingTime === 'number' &&
      response.timestamp !== undefined
    );
  }

  private handleError(error: any): Error {
    // If it's already an error with our specific messages, re-throw it
    if (error.message === 'Invalid response format from AI backend') {
      return error;
    }

    if (error.response) {
      const status = error.response.status;
      const message = error.response.data?.message || error.response.data?.error;

      switch (status) {
        case 400:
          return new Error('Invalid AI provider');
        case 401:
          return new Error('Invalid API key');
        case 429:
          return new Error('Rate limit exceeded');
        case 500:
          return new Error('Backend unavailable');
        case 503:
          return new Error('Backend unavailable');
        default:
          return new Error(message || `Request failed with status ${status}`);
      }
    } else if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
      return new Error('Request timeout (>30s)');
    } else if (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error')) {
      return new Error('Backend unavailable');
    } else {
      // For generic errors, always return the same consistent message
      return new Error('AI response generation failed');
    }
  }
}

export const aiResponseClient = new AIResponseClient();
