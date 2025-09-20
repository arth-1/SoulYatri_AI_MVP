import { logger } from '../utils/logger';

export interface ConversationMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  emotionalTone?: string;
  audioUrl?: string;
}

export interface ConversationSession {
  sessionId: string;
  messages: ConversationMessage[];
  createdAt: Date;
  updatedAt: Date;
  emotionalContext?: string;
}

export class ConversationHistoryService {
  private conversations: Map<string, ConversationSession> = new Map();
  private readonly MAX_SESSIONS = 1000; // Limit memory usage
  private readonly MAX_MESSAGES_PER_SESSION = 100;

  // Add a message to a conversation
  addMessage(
    sessionId: string, 
    message: Omit<ConversationMessage, 'id' | 'timestamp'>
  ): ConversationMessage {
    const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const fullMessage: ConversationMessage = {
      ...message,
      id: messageId,
      timestamp: new Date(),
    };

    // Get or create conversation
    let conversation = this.conversations.get(sessionId);
    if (!conversation) {
      conversation = {
        sessionId,
        messages: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      this.conversations.set(sessionId, conversation);
    }

    // Add message
    conversation.messages.push(fullMessage);
    conversation.updatedAt = new Date();

    // Limit messages per session
    if (conversation.messages.length > this.MAX_MESSAGES_PER_SESSION) {
      conversation.messages = conversation.messages.slice(-this.MAX_MESSAGES_PER_SESSION);
    }

    // Limit total sessions (LRU eviction)
    if (this.conversations.size > this.MAX_SESSIONS) {
      const sessions = Array.from(this.conversations.entries())
        .sort(([, a], [, b]) => a.updatedAt.getTime() - b.updatedAt.getTime());
      if (sessions.length > 0) {
        const oldestSessionId = sessions[0]?.[0];
        if (oldestSessionId) {
          this.conversations.delete(oldestSessionId);
        }
      }
    }

    logger.info('Message added to conversation history', {
      sessionId,
      messageId,
      role: message.role,
      messageCount: conversation.messages.length
    });

    return fullMessage;
  }

  // Get conversation history
  getConversation(sessionId: string): ConversationSession | null {
    return this.conversations.get(sessionId) || null;
  }

  // Get recent messages for context (last N messages)
  getRecentMessages(sessionId: string, limit: number = 10): ConversationMessage[] {
    const conversation = this.conversations.get(sessionId);
    if (!conversation) return [];
    
    return conversation.messages.slice(-limit);
  }

  // Get conversation history in format expected by Gemini
  getConversationContext(sessionId: string, limit: number = 10): Array<{ role: 'user' | 'assistant'; content: string }> {
    const messages = this.getRecentMessages(sessionId, limit);
    return messages.map(msg => ({
      role: msg.role,
      content: msg.content
    }));
  }

  // Update emotional context for a session
  updateEmotionalContext(sessionId: string, emotionalContext: string): void {
    const conversation = this.conversations.get(sessionId);
    if (conversation) {
      conversation.emotionalContext = emotionalContext;
      conversation.updatedAt = new Date();
    }
  }

  // Get all sessions (for UI display)
  getAllSessions(): ConversationSession[] {
    return Array.from(this.conversations.values())
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  }

  // Delete a conversation
  deleteConversation(sessionId: string): boolean {
    return this.conversations.delete(sessionId);
  }

  // Clear all conversations
  clearAll(): void {
    this.conversations.clear();
    logger.info('All conversation history cleared');
  }

  // Get conversation statistics
  getStats() {
    const totalSessions = this.conversations.size;
    const totalMessages = Array.from(this.conversations.values())
      .reduce((sum, conv) => sum + conv.messages.length, 0);
    
    return {
      totalSessions,
      totalMessages,
      memoryUsage: process.memoryUsage()
    };
  }
}

// Singleton instance
export const conversationHistoryService = new ConversationHistoryService();