import axios from 'axios';
import FormData from 'form-data';
import fs from 'fs';
import { config } from '../config/index';
import { logger } from '../utils/logger';

export interface STTResponse {
  transcript: string;
  confidence: number;
  language?: string;
  duration?: number;
}

export interface STTError {
  message: string;
  code: string;
  details?: any;
}

export class ElevenLabsSTTService {
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor() {
    if (!config.elevenLabs.apiKey) {
      throw new Error('ElevenLabs API key is required');
    }
    
    this.baseUrl = config.elevenLabs.baseUrl;
    this.apiKey = config.elevenLabs.apiKey;
  }

  private async makeSTTRequest(audioFilePath: string): Promise<any> {
    const form = new FormData();
    
    // Add the audio file to the form - ElevenLabs expects 'file' parameter
    form.append('file', fs.createReadStream(audioFilePath));
    
    // ElevenLabs STT specific parameters - use valid model_id
    form.append('model_id', 'scribe_v1');
    form.append('language_code', 'en'); // Default to English, can be made configurable
    
    const headers = {
      'xi-api-key': this.apiKey,
      ...form.getHeaders(),
    };

    try {
      const response = await axios.post(
        `${this.baseUrl}/speech-to-text`,
        form,
        {
          headers,
          timeout: 30000, // 30 seconds timeout
        }
      );

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        logger.error('ElevenLabs STT API error', {
          status: error.response?.status,
          statusText: error.response?.statusText,
          data: error.response?.data,
          message: error.message
        });
        
        throw new Error(
          `ElevenLabs STT API error: ${error.response?.status} - ${
            error.response?.data?.detail || error.message
          }`
        );
      }
      
      logger.error('Unexpected error in STT request', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      
      throw new Error('Unexpected error during speech-to-text conversion');
    }
  }

  async transcribeAudio(audioFilePath: string, sessionId?: string): Promise<STTResponse> {
    try {
      logger.info('Starting speech-to-text transcription', {
        audioFilePath,
        sessionId
      });

      // Check if file exists
      if (!fs.existsSync(audioFilePath)) {
        throw new Error(`Audio file not found: ${audioFilePath}`);
      }

      // Get file stats for logging
      const stats = fs.statSync(audioFilePath);
      const fileSizeKB = Math.round(stats.size / 1024);
      
      logger.info('Audio file details', {
        size: `${fileSizeKB}KB`,
        sessionId
      });

      // Make the API request
      const apiResponse = await this.makeSTTRequest(audioFilePath);
      
      // ElevenLabs response structure
      const transcript = apiResponse.text || '';
      const confidence = apiResponse.confidence || 0.9; // Default confidence if not provided
      
      if (!transcript || transcript.trim().length === 0) {
        logger.warn('Empty transcript received', { sessionId });
        return {
          transcript: '',
          confidence: 0,
          language: 'en'
        };
      }

      const result: STTResponse = {
        transcript: transcript.trim(),
        confidence,
        language: apiResponse.detected_language || 'en',
        duration: apiResponse.duration_seconds
      };

      logger.info('Speech-to-text transcription completed', {
        transcriptLength: result.transcript.length,
        confidence: result.confidence,
        language: result.language,
        sessionId
      });

      return result;

    } catch (error) {
      logger.error('Error in speech-to-text transcription', {
        error: error instanceof Error ? error.message : 'Unknown error',
        audioFilePath,
        sessionId
      });

      // Re-throw with more context
      throw new Error(
        `Speech-to-text transcription failed: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`
      );
    }
  }

  async validateAudioFile(filePath: string): Promise<{ isValid: boolean; error?: string }> {
    try {
      if (!fs.existsSync(filePath)) {
        return { isValid: false, error: 'File does not exist' };
      }

      const stats = fs.statSync(filePath);
      
      // Check file size (max 25MB for ElevenLabs)
      const maxSizeBytes = 25 * 1024 * 1024; // 25MB
      if (stats.size > maxSizeBytes) {
        return { 
          isValid: false, 
          error: `File too large: ${Math.round(stats.size / 1024 / 1024)}MB (max 25MB)` 
        };
      }

      // Check if file is empty
      if (stats.size === 0) {
        return { isValid: false, error: 'File is empty' };
      }

      return { isValid: true };

    } catch (error) {
      return { 
        isValid: false, 
        error: error instanceof Error ? error.message : 'Unknown validation error' 
      };
    }
  }

  async getSupportedLanguages(): Promise<string[]> {
    // ElevenLabs supported languages for STT
    return [
      'en', // English
      'es', // Spanish
      'fr', // French
      'de', // German
      'it', // Italian
      'pt', // Portuguese
      'pl', // Polish
      'tr', // Turkish
      'ru', // Russian
      'nl', // Dutch
      'cs', // Czech
      'ar', // Arabic
      'zh', // Chinese
      'ja', // Japanese
      'ko', // Korean
      'hi'  // Hindi
    ];
  }

  async healthCheck(): Promise<{ status: 'healthy' | 'unhealthy'; details?: string }> {
    try {
      // Make a simple request to check API availability
      const response = await axios.get(`${this.baseUrl}/user`, {
        headers: {
          'xi-api-key': this.apiKey,
        },
        timeout: 10000, // 10 seconds
      });

      if (response.status === 200) {
        return { status: 'healthy' };
      } else {
        return { 
          status: 'unhealthy', 
          details: `API returned status ${response.status}` 
        };
      }

    } catch (error) {
      logger.error('ElevenLabs STT health check failed', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return { 
        status: 'unhealthy', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }
}