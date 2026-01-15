import { apiClient } from './api-service';
import { AIProviderType } from '../types/providers';
import { API_ENDPOINTS } from '../utils/constants';
import { logger } from '../utils/logger';

export interface ConversationContext {
  history?: Array<{ role: string; content: string }>;
  meetingType?: string;
  domain?: string;
}

export interface AISettings {
  aiProvider: AIProviderType;
  model?: string;
  responseStyle?: string;
  temperature?: number;
}

export interface AIResponse {
  response: string;
  provider: string;
  model: string;
  processingTime: number;
  timestamp: Date;
}

/**
 * AI Response Client for generating AI responses from transcribed text
 * This is a placeholder for Task 4 implementation
 * Text (not audio) is sent to backend for AI processing
 */
class AIResponseClient {
  /**
   * Generate AI response from transcribed text
   * @param transcribedText - The transcribed text from STT
   * @param context - Conversation context and history
   * @param settings - AI provider settings
   * @returns AI-generated response
   */
  async generateResponse(
    transcribedText: string,
    context: ConversationContext,
    settings: AISettings
  ): Promise<AIResponse> {
    logger.info('Generating AI response', {
      provider: settings.aiProvider,
      model: settings.model,
      textLength: transcribedText.length,
    });

    try {
      const response = await apiClient.post<AIResponse>(
        API_ENDPOINTS.GENERATE_RESPONSE,
        {
          text: transcribedText,
          aiProvider: settings.aiProvider,
          model: settings.model,
          responseStyle: settings.responseStyle,
          temperature: settings.temperature,
          context: context.history,
          meetingType: context.meetingType,
          domain: context.domain,
        },
        {
          timeout: 30000, // 30 seconds for AI response
        }
      );

      // Convert timestamp string to Date object
      return {
        ...response,
        timestamp: new Date(response.timestamp),
      };
    } catch (error: any) {
      logger.error('AI response generation failed', error);
      throw this.handleError(error);
    }
  }

  private handleError(error: any): Error {
    if (error.response) {
      const status = error.response.status;
      const message = error.response.data?.message || error.response.data?.error;

      switch (status) {
        case 400:
          return new Error(message || 'Invalid request for AI response');
        case 401:
          return new Error('Authentication required. Please sign in.');
        case 403:
          return new Error('Access denied. Check your API keys.');
        case 429:
          return new Error('Rate limit exceeded. Please try again later.');
        case 500:
          return new Error('Server error during AI response generation.');
        case 503:
          return new Error('AI service temporarily unavailable');
        default:
          return new Error(message || `AI response failed with status ${status}`);
      }
    } else if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
      return new Error('AI response timeout. Please try again.');
    } else if (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error')) {
      return new Error('Network error. Please check your connection and ensure backend is running.');
    } else {
      return new Error(error.message || 'AI response generation failed. Please try again.');
    }
  }
}

export const aiResponseClient = new AIResponseClient();
