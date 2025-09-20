import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Message, ConversationSession } from '@/types';
import { v4 as uuidv4 } from 'uuid';

interface ConversationState {
  // Current session
  currentSession: ConversationSession | null;
  currentMessage: string;
  isLoading: boolean;
  isRecording: boolean;
  isPlaying: boolean;
  error: string | null;
  
  // History
  sessions: ConversationSession[];
  
  // Voice settings
  selectedVoiceId: string | null;
  isVoiceEnabled: boolean;
  
  // Actions
  setCurrentMessage: (message: string) => void;
  setLoading: (loading: boolean) => void;
  setRecording: (recording: boolean) => void;
  setPlaying: (playing: boolean) => void;
  setError: (error: string | null) => void;
  
  // Session management
  startNewSession: () => void;
  loadSession: (sessionId: string) => void;
  addMessage: (message: Omit<Message, 'id' | 'timestamp'>) => void;
  updateLastMessage: (updates: Partial<Message>) => void;
  
  // Session history
  saveSession: () => void;
  deleteSession: (sessionId: string) => void;
  clearAllSessions: () => void;
  
  // Voice settings
  setSelectedVoice: (voiceId: string) => void;
  toggleVoice: () => void;
}

export const useConversationStore = create<ConversationState>()(
  persist(
    (set, get) => ({
      // Initial state
      currentSession: null,
      currentMessage: '',
      isLoading: false,
      isRecording: false,
      isPlaying: false,
      error: null,
      sessions: [],
      selectedVoiceId: null,
      isVoiceEnabled: true,

      // Actions
      setCurrentMessage: (message) => set({ currentMessage: message }),
      setLoading: (loading) => set({ isLoading: loading }),
      setRecording: (recording) => set({ isRecording: recording }),
      setPlaying: (playing) => set({ isPlaying: playing }),
      setError: (error) => set({ error }),

      // Session management
      startNewSession: () => {
        const newSession: ConversationSession = {
          id: uuidv4(),
          messages: [],
          createdAt: new Date(),
          updatedAt: new Date(),
          title: 'New Conversation'
        };
        set({ 
          currentSession: newSession,
          currentMessage: '',
          error: null 
        });
      },

      loadSession: (sessionId) => {
        const sessions = get().sessions;
        const session = sessions.find(s => s.id === sessionId);
        if (session) {
          set({ 
            currentSession: session,
            currentMessage: '',
            error: null 
          });
        }
      },

      addMessage: (messageData) => {
        const { currentSession } = get();
        if (!currentSession) return;

        const newMessage: Message = {
          ...messageData,
          id: uuidv4(),
          timestamp: new Date()
        };

        const updatedSession = {
          ...currentSession,
          messages: [...currentSession.messages, newMessage],
          updatedAt: new Date(),
          // Auto-generate title from first user message
          title: currentSession.messages.length === 0 && messageData.role === 'user' 
            ? messageData.content.substring(0, 50) + (messageData.content.length > 50 ? '...' : '')
            : currentSession.title
        };

        set({ currentSession: updatedSession });
      },

      updateLastMessage: (updates) => {
        const { currentSession } = get();
        if (!currentSession || currentSession.messages.length === 0) return;

        const messages = [...currentSession.messages];
        const lastMessage = messages[messages.length - 1];
        messages[messages.length - 1] = { ...lastMessage, ...updates };

        const updatedSession = {
          ...currentSession,
          messages,
          updatedAt: new Date()
        };

        set({ currentSession: updatedSession });
      },

      saveSession: () => {
        const { currentSession, sessions } = get();
        if (!currentSession) return;

        const existingIndex = sessions.findIndex(s => s.id === currentSession.id);
        let updatedSessions;

        if (existingIndex >= 0) {
          updatedSessions = [...sessions];
          updatedSessions[existingIndex] = currentSession;
        } else {
          updatedSessions = [currentSession, ...sessions];
        }

        set({ sessions: updatedSessions });
      },

      deleteSession: (sessionId) => {
        const { sessions, currentSession } = get();
        const updatedSessions = sessions.filter(s => s.id !== sessionId);
        
        // If we're deleting the current session, clear it
        const updatedCurrentSession = currentSession?.id === sessionId ? null : currentSession;
        
        set({ 
          sessions: updatedSessions,
          currentSession: updatedCurrentSession
        });
      },

      clearAllSessions: () => {
        set({ 
          sessions: [],
          currentSession: null
        });
      },

      // Voice settings
      setSelectedVoice: (voiceId) => set({ selectedVoiceId: voiceId }),
      toggleVoice: () => set((state) => ({ isVoiceEnabled: !state.isVoiceEnabled })),
    }),
    {
      name: 'soul-yatri-conversation',
      partialize: (state) => ({
        sessions: state.sessions,
        selectedVoiceId: state.selectedVoiceId,
        isVoiceEnabled: state.isVoiceEnabled,
      }),
    }
  )
);