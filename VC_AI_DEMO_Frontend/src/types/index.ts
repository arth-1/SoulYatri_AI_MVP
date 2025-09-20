export interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  type?: 'text' | 'audio';
  timestamp: Date;
  emotionalTone?: 'calm' | 'empathetic' | 'supportive' | 'gentle' | 'reassuring';
  audioUrl?: string;
  isAudio?: boolean;
}

export interface ConversationSession {
  id: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
  title?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    message: string;
    code: string;
    details?: any;
  };
}

export interface TextConversationResponse {
  sessionId: string;
  response: {
    message: string;
    emotionalTone: 'calm' | 'empathetic' | 'supportive' | 'gentle' | 'reassuring';
    confidence: number;
  };
  followUpQuestions: string[];
  detectedEmotionalState: string;
  conversationHistory: Array<{
    role: 'user' | 'assistant';
    content: string;
  }>;
}

export interface AudioConversationResponse {
  sessionId: string;
  userInput: {
    transcript: string;
    confidence: number;
    language: string;
    duration: number;
  };
  response: {
    message: string;
    emotionalTone: 'calm' | 'empathetic' | 'supportive' | 'gentle' | 'reassuring';
    confidence: number;
    audioUrl?: string;
    audioFilePath?: string;
  };
  followUpQuestions: string[];
  detectedEmotionalState: string;
  conversationHistory: Array<{
    role: 'user' | 'assistant';
    content: string;
  }>;
}

export interface Voice {
  voice_id: string;
  name: string;
  category: string;
  description: string;
}

export interface AudioRecording {
  blob: Blob;
  duration: number;
  url: string;
}