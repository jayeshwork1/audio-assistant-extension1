import { useState, useCallback, useEffect } from 'react';
import { aiResponseClient, AIResponseResult, ConversationMessage } from '../../shared/services/ai-response-client';
import { conversationMemoryService } from '../../shared/services/conversation-memory-service';
import { contextAwarenessService } from '../../shared/services/context-awareness-service';
import { responseStyleService, StyledResponse } from '../../shared/services/response-style-service';
import { ResponseStyle } from '../../shared/types/response-styles';
import { useSettings } from './useSettings';

export interface UseAIResponseResult {
  // State
  isLoading: boolean;
  error: string | null;
  response: AIResponseResult | null;
  styledResponse: StyledResponse | null;
  context: ConversationMessage[];
  
  // Methods
  generateResponse: (text: string, style?: ResponseStyle) => Promise<void>;
  clearResponse: () => void;
  resetError: () => void;
  
  // Metadata
  sessionId: string | null;
  estimatedTime: number | null;
}

/**
 * Hook that manages AI response generation lifecycle
 */
export const useAIResponse = (): UseAIResponseResult => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<AIResponseResult | null>(null);
  const [styledResponse, setStyledResponse] = useState<StyledResponse | null>(null);
  const [context, setContext] = useState<ConversationMessage[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [estimatedTime, setEstimatedTime] = useState<number | null>(null);
  const { settings } = useSettings();

  // Initialize session from storage
  useEffect(() => {
    const initSession = async () => {
      try {
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.session) {
          const result = await chrome.storage.session.get(['ai_session_id']);
          if (result.ai_session_id) {
            setSessionId(result.ai_session_id);
            const history = await conversationMemoryService.getContext(result.ai_session_id);
            setContext(history);
          }
        }
      } catch (err) {
        console.error('Failed to initialize AI session', err);
      }
    };
    initSession();
  }, []);

  const generateResponse = useCallback(async (text: string, style: ResponseStyle = ResponseStyle.FORMAL) => {
    if (!text || text.trim().length === 0) {
      setError('Text is required for AI generation');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      let currentSessionId = sessionId;
      if (!currentSessionId) {
        const session = await conversationMemoryService.createSession();
        currentSessionId = session.id;
        setSessionId(currentSessionId);
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.session) {
          await chrome.storage.session.set({ ai_session_id: currentSessionId });
        }
      }

      // Get context from memory
      const messageHistory = await conversationMemoryService.getContext(currentSessionId);
      
      // Detect context from input text
      const detectedContext = contextAwarenessService.detectContext(text);

      const result = await aiResponseClient.generateResponse({
        text,
        aiProvider: settings.aiProvider,
        responseStyle: style,
        model: settings.aiModel?.[settings.aiProvider],
        context: messageHistory,
        language: settings.language,
        userSettings: {
          meetingType: detectedContext.meetingType,
          domain: detectedContext.domain,
        }
      });

      // Add messages to conversation memory
      await conversationMemoryService.addMessage(currentSessionId, {
        role: 'user',
        content: text,
        timestamp: new Date(),
      });

      await conversationMemoryService.addMessage(currentSessionId, {
        role: 'assistant',
        content: result.text,
        timestamp: result.timestamp,
        metadata: {
          confidence: result.confidence,
          sourceProvider: result.providerUsed,
        }
      });

      // Apply response style transformation
      const styled = responseStyleService.applyStyle(result.text, style);

      setResponse(result);
      setStyledResponse(styled);
      setEstimatedTime(result.processingTime / 1000);
      
      // Update local context state
      const updatedHistory = await conversationMemoryService.getContext(currentSessionId);
      setContext(updatedHistory);

    } catch (err: any) {
      setError(err.message || 'AI response generation failed');
    } finally {
      setIsLoading(false);
    }
  }, [sessionId, settings]);

  const clearResponse = useCallback(() => {
    setResponse(null);
    setStyledResponse(null);
    setEstimatedTime(null);
  }, []);

  const resetError = useCallback(() => {
    setError(null);
  }, []);

  return {
    isLoading,
    error,
    response,
    styledResponse,
    context,
    generateResponse,
    clearResponse,
    resetError,
    sessionId,
    estimatedTime,
  };
};
