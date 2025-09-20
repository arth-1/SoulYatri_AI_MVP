import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config/index';
import { logger } from '../utils/logger';

export interface TTSOptions {
  text: string;
  voiceId?: string;
  emotionalTone?: 'calm' | 'empathetic' | 'supportive' | 'gentle' | 'reassuring';
  stability?: number;
  similarityBoost?: number;
  style?: number;
  useSpeakerBoost?: boolean;
  sessionId?: string;
}

export interface TTSResponse {
  audioFilePath: string;
  audioUrl?: string;
  duration?: number;
  voiceId: string;
  metadata: {
    text: string;
    emotionalTone: string;
    voiceSettings: any;
  };
}

export interface VoiceSettings {
  stability: number;
  similarity_boost: number;
  style: number;
  use_speaker_boost: boolean;
}

export class ElevenLabsTTSService {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly defaultVoiceId: string;
  private readonly outputDir: string;

  constructor() {
    if (!config.elevenLabs.apiKey) {
      throw new Error('ElevenLabs API key is required');
    }
    
    this.baseUrl = config.elevenLabs.baseUrl;
    this.apiKey = config.elevenLabs.apiKey;
    this.defaultVoiceId = config.elevenLabs.voiceId;
    this.outputDir = path.join(config.upload.uploadDir, 'generated-audio');
    
    // Ensure output directory exists
    this.ensureOutputDirectory();
  }

  private ensureOutputDirectory(): void {
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
      logger.info('Created TTS output directory', { path: this.outputDir });
    }
  }

  private getVoiceSettingsForEmotion(emotion: string): VoiceSettings {
    // Use optimized settings for faster generation
    const optimizedSettings = config.elevenLabs.optimizedSettings;
    
    const emotionSettings: Record<string, VoiceSettings> = {
      calm: {
        stability: optimizedSettings.stability,
        similarity_boost: optimizedSettings.similarityBoost,
        style: optimizedSettings.style,
        use_speaker_boost: true
      },
      empathetic: {
        stability: optimizedSettings.stability - 0.1,
        similarity_boost: optimizedSettings.similarityBoost + 0.1,
        style: optimizedSettings.style + 0.2,
        use_speaker_boost: true
      },
      supportive: {
        stability: optimizedSettings.stability + 0.1,
        similarity_boost: optimizedSettings.similarityBoost,
        style: optimizedSettings.style + 0.1,
        use_speaker_boost: true
      },
      gentle: {
        stability: optimizedSettings.stability + 0.2,
        similarity_boost: optimizedSettings.similarityBoost + 0.15,
        style: optimizedSettings.style,
        use_speaker_boost: true
      },
      reassuring: {
        stability: optimizedSettings.stability,
        similarity_boost: optimizedSettings.similarityBoost,
        style: optimizedSettings.style + 0.1,
        use_speaker_boost: true
      }
    };

    return emotionSettings[emotion] ?? emotionSettings.calm;
  }

  private async generateAudioFile(options: TTSOptions): Promise<Buffer> {
    const voiceId = options.voiceId || this.defaultVoiceId;
    const emotionalTone = options.emotionalTone || 'calm';
    
    const voiceSettings = {
      ...this.getVoiceSettingsForEmotion(emotionalTone),
      // Override with any custom settings provided
      ...(options.stability !== undefined && { stability: options.stability }),
      ...(options.similarityBoost !== undefined && { similarity_boost: options.similarityBoost }),
      ...(options.style !== undefined && { style: options.style }),
      ...(options.useSpeakerBoost !== undefined && { use_speaker_boost: options.useSpeakerBoost })
    };

    const requestBody = {
      text: options.text,
      model_id: "eleven_multilingual_v2",
      voice_settings: voiceSettings
    };

    try {
      logger.info('Generating TTS audio', {
        textLength: options.text.length,
        voiceId,
        emotionalTone,
        voiceSettings,
        sessionId: options.sessionId
      });

      const response = await axios.post(
        `${this.baseUrl}/text-to-speech/${voiceId}`,
        requestBody,
        {
          headers: {
            'Accept': 'audio/mpeg',
            'Content-Type': 'application/json',
            'xi-api-key': this.apiKey,
          },
          responseType: 'arraybuffer',
          timeout: 30000, // 30 seconds timeout
        }
      );

      if (response.status !== 200) {
        throw new Error(`ElevenLabs TTS API returned status ${response.status}`);
      }

      return Buffer.from(response.data);

    } catch (error) {
      if (axios.isAxiosError(error)) {
        logger.error('ElevenLabs TTS API error', {
          status: error.response?.status,
          statusText: error.response?.statusText,
          data: error.response?.data,
          message: error.message,
          sessionId: options.sessionId
        });
        
        throw new Error(
          `ElevenLabs TTS API error: ${error.response?.status} - ${
            error.response?.data?.detail || error.message
          }`
        );
      }
      
      logger.error('Unexpected error in TTS request', {
        error: error instanceof Error ? error.message : 'Unknown error',
        sessionId: options.sessionId
      });
      
      throw new Error('Unexpected error during text-to-speech conversion');
    }
  }

  async synthesizeSpeech(options: TTSOptions): Promise<TTSResponse> {
    try {
      logger.info('Starting text-to-speech synthesis', {
        textLength: options.text.length,
        emotionalTone: options.emotionalTone || 'calm',
        sessionId: options.sessionId
      });

      // Validate input
      if (!options.text || options.text.trim().length === 0) {
        throw new Error('Text is required for speech synthesis');
      }

      if (options.text.length > 2500) {
        throw new Error('Text is too long (max 2500 characters)');
      }

      // Generate audio buffer
      const audioBuffer = await this.generateAudioFile(options);
      
      // Create unique filename
      const timestamp = Date.now();
      const uuid = uuidv4().substring(0, 8);
      const filename = `tts_${timestamp}_${uuid}.mp3`;
      const audioFilePath = path.join(this.outputDir, filename);

      // Save audio file
      fs.writeFileSync(audioFilePath, audioBuffer);

      const voiceSettings = this.getVoiceSettingsForEmotion(options.emotionalTone || 'calm');

      const result: TTSResponse = {
        audioFilePath,
        voiceId: options.voiceId || this.defaultVoiceId,
        metadata: {
          text: options.text,
          emotionalTone: options.emotionalTone || 'calm',
          voiceSettings
        }
      };

      logger.info('Text-to-speech synthesis completed', {
        audioFilePath,
        fileSizeKB: Math.round(audioBuffer.length / 1024),
        emotionalTone: options.emotionalTone || 'calm',
        sessionId: options.sessionId
      });

      return result;

    } catch (error) {
      logger.error('Error in text-to-speech synthesis', {
        error: error instanceof Error ? error.message : 'Unknown error',
        text: options.text?.substring(0, 100), // Log first 100 chars for debugging
        sessionId: options.sessionId
      });

      throw new Error(
        `Text-to-speech synthesis failed: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`
      );
    }
  }

  async getAvailableVoices(): Promise<any[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/voices`, {
        headers: {
          'xi-api-key': this.apiKey,
        },
        timeout: 10000,
      });

      return response.data.voices || [];

    } catch (error) {
      logger.error('Error fetching available voices', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      // Return default voice info as fallback
      return [{
        voice_id: this.defaultVoiceId,
        name: 'Bella',
        category: 'premade',
        description: 'Young and calming voice'
      }];
    }
  }

  async getVoiceById(voiceId: string): Promise<any> {
    try {
      const response = await axios.get(`${this.baseUrl}/voices/${voiceId}`, {
        headers: {
          'xi-api-key': this.apiKey,
        },
        timeout: 10000,
      });

      return response.data;

    } catch (error) {
      logger.error('Error fetching voice details', {
        voiceId,
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      throw new Error(`Voice not found: ${voiceId}`);
    }
  }

  async cleanupOldAudioFiles(maxAgeHours: number = 24): Promise<void> {
    try {
      const files = fs.readdirSync(this.outputDir);
      const maxAgeMs = maxAgeHours * 60 * 60 * 1000;
      let deletedCount = 0;

      for (const file of files) {
        const filePath = path.join(this.outputDir, file);
        const stats = fs.statSync(filePath);
        
        if (Date.now() - stats.mtime.getTime() > maxAgeMs) {
          fs.unlinkSync(filePath);
          deletedCount++;
        }
      }

      logger.info('Cleaned up old audio files', {
        deletedCount,
        maxAgeHours
      });

    } catch (error) {
      logger.error('Error cleaning up old audio files', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async healthCheck(): Promise<{ status: 'healthy' | 'unhealthy'; details?: string }> {
    try {
      // Test with a simple synthesis request
      const testOptions: TTSOptions = {
        text: 'Hello, this is a health check.',
        emotionalTone: 'calm'
      };

      await this.generateAudioFile(testOptions);
      
      return { status: 'healthy' };

    } catch (error) {
      logger.error('ElevenLabs TTS health check failed', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return { 
        status: 'unhealthy', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  getOutputDirectory(): string {
    return this.outputDir;
  }

  async deleteAudioFile(filePath: string): Promise<void> {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        logger.info('Deleted audio file', { filePath });
      }
    } catch (error) {
      logger.error('Error deleting audio file', {
        filePath,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
}