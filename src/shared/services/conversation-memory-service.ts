import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger';
import { storage } from '../utils/storage';

// Cross-platform UUID generation
const generateUUID = () => {
  if (typeof jest !== 'undefined') {
    return `test-session-${Date.now()}`;
  }
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `session-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
};

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  metadata?: {
    confidence?: number;
    sourceProvider?: string;
  };
}

export interface ConversationSession {
  id: string;
  messages: ConversationMessage[];
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
}

interface ConversationStorage {
  [sessionId: string]: ConversationSession;
}

export class ConversationMemoryService {
  private readonly STORAGE_KEY = 'ai_conversations';

  /**
   * Create a new conversation session
   * @returns The created session
   */
  async createSession(): Promise<ConversationSession> {
    try {
      const sessionId = this.generateSessionId();
      const now = new Date();

      const session: ConversationSession = {
        id: sessionId,
        messages: [],
        createdAt: now,
        updatedAt: now,
        isActive: true,
      };

      await this.saveSession(session);

      logger.info('Created new conversation session', { sessionId });

      return session;
    } catch (error) {
      logger.error('Failed to create conversation session', error);
      throw error;
    }
  }

  /**
   * Generate a unique session ID
   * @returns Unique session ID
   */
  private generateSessionId(): string {
    return uuidv4();
  }

  /**
   * Add a message to a session
   * @param sessionId - The session ID
   * @param message - The message to add
   */
  async addMessage(sessionId: string, message: ConversationMessage): Promise<void> {
    try {
      const session = await this.getSession(sessionId);

      if (!session) {
        throw new Error(`Session not found: ${sessionId}`);
      }

      if (!session.isActive) {
        throw new Error(`Session is not active: ${sessionId}`);
      }

      session.messages.push(message);

      // Enforce max 20 messages - keep only the most recent
      if (session.messages.length > 20) {
        const removedCount = session.messages.length - 20;
        session.messages = session.messages.slice(-20);
        logger.debug('Trimmed messages to maintain max limit', { sessionId, removedCount });
      }

      session.updatedAt = new Date();

      await this.saveSession(session);

      logger.debug('Added message to session', { sessionId, messageRole: message.role });
    } catch (error) {
      logger.error('Failed to add message to session', error);
      throw error;
    }
  }

  /**
   * Get conversation context (recent messages) for a session
   * @param sessionId - The session ID
   * @param maxMessages - Maximum number of messages to return (default: 10)
   * @returns Array of recent messages
   */
  async getContext(sessionId: string, maxMessages: number = 10): Promise<ConversationMessage[]> {
    try {
      const session = await this.getSession(sessionId);

      if (!session) {
        logger.warn('Session not found when getting context', { sessionId });
        return [];
      }

      const context = session.messages.slice(-maxMessages);

      logger.debug('Retrieved conversation context', { sessionId, messageCount: context.length });

      return context;
    } catch (error) {
      logger.error('Failed to get conversation context', error);
      return [];
    }
  }

  /**
   * Get a specific session by ID
   * @param sessionId - The session ID
   * @returns The session or null if not found
   */
  async getSession(sessionId: string): Promise<ConversationSession | null> {
    try {
      const conversations = await this.getAllConversations();
      const session = conversations[sessionId];

      if (!session) {
        return null;
      }

      // Convert timestamp strings back to Date objects
      return {
        ...session,
        createdAt: new Date(session.createdAt),
        updatedAt: new Date(session.updatedAt),
        messages: session.messages.map(msg => ({
          ...msg,
          timestamp: new Date(msg.timestamp),
        })),
      };
    } catch (error) {
      logger.error('Failed to get session', error);
      return null;
    }
  }

  /**
   * List all conversation sessions
   * @returns Array of sessions (max 10), sorted by updatedAt descending
   */
  async listSessions(): Promise<ConversationSession[]> {
    try {
      const conversations = await this.getAllConversations();
      const sessions = Object.values(conversations);

      // Convert timestamp strings back to Date objects
      const convertedSessions = sessions.map(session => ({
        ...session,
        createdAt: new Date(session.createdAt),
        updatedAt: new Date(session.updatedAt),
        messages: session.messages.map(msg => ({
          ...msg,
          timestamp: new Date(msg.timestamp),
        })),
      }));

      // Sort by updatedAt descending (most recent first)
      convertedSessions.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

      // Limit to max 10 sessions
      const limitedSessions = convertedSessions.slice(0, 10);

      logger.debug('Listed sessions', { totalSessions: sessions.length, returnedSessions: limitedSessions.length });

      return limitedSessions;
    } catch (error) {
      logger.error('Failed to list sessions', error);
      return [];
    }
  }

  /**
   * Close a session (set isActive = false)
   * @param sessionId - The session ID
   */
  async closeSession(sessionId: string): Promise<void> {
    try {
      const session = await this.getSession(sessionId);

      if (!session) {
        throw new Error(`Session not found: ${sessionId}`);
      }

      session.isActive = false;
      session.updatedAt = new Date();

      await this.saveSession(session);

      logger.info('Closed conversation session', { sessionId });
    } catch (error) {
      logger.error('Failed to close session', error);
      throw error;
    }
  }

  /**
   * Clear old sessions (older than specified days)
   * @param olderThanDays - Number of days (default: 7)
   */
  async clearOldSessions(olderThanDays: number = 7): Promise<void> {
    try {
      const conversations = await this.getAllConversations();
      const now = new Date();
      const cutoffDate = new Date(now.getTime() - olderThanDays * 24 * 60 * 60 * 1000);

      const sessionsToDelete: string[] = [];

      Object.entries(conversations).forEach(([sessionId, session]) => {
        const updatedAt = new Date(session.updatedAt);
        if (updatedAt < cutoffDate) {
          sessionsToDelete.push(sessionId);
        }
      });

      if (sessionsToDelete.length > 0) {
        for (const sessionId of sessionsToDelete) {
          delete conversations[sessionId];
        }

        await chrome.storage.local.set({ [this.STORAGE_KEY]: conversations });

        logger.info('Cleared old sessions', { count: sessionsToDelete.length, olderThanDays });
      } else {
        logger.debug('No old sessions to clear', { olderThanDays });
      }
    } catch (error) {
      logger.error('Failed to clear old sessions', error);
      throw error;
    }
  }

  /**
   * Save a session to storage
   * @param session - The session to save
   */
  private async saveSession(session: ConversationSession): Promise<void> {
    const conversations = await this.getAllConversations();
    conversations[session.id] = session;
    await storage.set(this.STORAGE_KEY, conversations);
  }

  /**
   * Get all conversations from storage
   * @returns All conversations
   */
  private async getAllConversations(): Promise<ConversationStorage> {
    return (await storage.get<ConversationStorage>(this.STORAGE_KEY)) || {};
  }
}

export const conversationMemoryService = new ConversationMemoryService();