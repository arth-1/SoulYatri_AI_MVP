import axios from 'axios';
import { 
  ApiResponse, 
  TextConversationResponse, 
  AudioConversationResponse, 
  Voice 
} from '@/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

// Create axios instance with optimized config for speed
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000, // Reduced timeout for faster failure detection
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'Cache-Control': 'no-cache', // Prevent caching issues
  },
  // Optimize connection settings
  maxRedirects: 3,
  validateStatus: function (status) {
    return status >= 200 && status < 300; // default
  },
});

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export class SoulYatriAPI {
  // Health check
  static async healthCheck(): Promise<boolean> {
    try {
      const response = await api.get('/health');
      return response.data.success && response.data.data.status === 'healthy';
    } catch (error) {
      return false;
    }
  }

  // Service health check
  static async serviceHealthCheck(): Promise<ApiResponse<any>> {
    try {
      const response = await api.get('/api/conversation/health');
      return response.data;
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.response?.data?.error?.message || 'Service health check failed',
          code: error.response?.data?.error?.code || 'HEALTH_CHECK_ERROR'
        }
      };
    }
  }

  // Text conversation
  static async sendTextMessage(
    message: string,
    sessionId?: string,
    conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>
  ): Promise<ApiResponse<TextConversationResponse>> {
    try {
      const response = await api.post('/api/conversation/text', {
        message,
        sessionId,
        conversationHistory,
      });
      return response.data;
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.response?.data?.error?.message || 'Failed to send message',
          code: error.response?.data?.error?.code || 'TEXT_CONVERSATION_ERROR'
        }
      };
    }
  }

  // Audio conversation with optimized upload
  static async sendAudioMessage(
    audioBlob: Blob,
    sessionId?: string,
    conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>,
    responseFormat: 'audio' | 'text' | 'both' = 'audio'
  ): Promise<ApiResponse<AudioConversationResponse>> {
    try {
      const formData = new FormData();
      
      // Use optimized filename and compression
      const filename = `audio_${Date.now()}.webm`;
      formData.append('audio', audioBlob, filename);
      
      if (sessionId) {
        formData.append('sessionId', sessionId);
      }
      
      if (conversationHistory) {
        formData.append('conversationHistory', JSON.stringify(conversationHistory));
      }
      
      formData.append('responseFormat', responseFormat);

      const response = await axios.post(
        `${API_BASE_URL}/api/conversation/audio`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          timeout: 30000, // Reduced timeout for faster response
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
          // Optimize upload progress
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
              console.log(`Upload Progress: ${percentCompleted}%`);
            }
          }
        }
      );

      return response.data;
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.response?.data?.error?.message || 'Failed to process audio',
          code: error.response?.data?.error?.code || 'AUDIO_CONVERSATION_ERROR'
        }
      };
    }
  }

  // Get available voices
  static async getVoices(): Promise<ApiResponse<{ voices: Voice[]; defaultVoiceId: string }>> {
    try {
      const response = await api.get('/api/conversation/voices');
      return response.data;
    } catch (error: any) {
      return {
        success: false,
        error: {
          message: error.response?.data?.error?.message || 'Failed to fetch voices',
          code: error.response?.data?.error?.code || 'VOICES_ERROR'
        }
      };
    }
  }

  // Stream audio file
  static getAudioUrl(filename: string): string {
    return `${API_BASE_URL}/api/conversation/audio/${filename}`;
  }

  // Download audio file
  static async downloadAudio(audioUrl: string): Promise<Blob | null> {
    try {
      const response = await axios.get(audioUrl, {
        responseType: 'blob',
        timeout: 30000,
      });
      return response.data;
    } catch (error) {
      console.error('Failed to download audio:', error);
      return null;
    }
  }
}

export default SoulYatriAPI;