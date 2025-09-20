import dotenv from 'dotenv';

dotenv.config();

export const config = {
  server: {
    port: parseInt(process.env.PORT || '8000', 10),
    env: process.env.NODE_ENV || 'development',
    keepAliveTimeout: 65000, // Keep connections alive longer
    headersTimeout: 66000, // Headers timeout
  },
  
  ai: {
    gemini: {
      apiKey: process.env.GEMINI_API_KEY || '',
      model: 'gemini-1.5-flash', // Switch to Flash model for higher quotas
      maxTokens: 100, // Reduce for faster responses
      temperature: 0.7,
    },
  },
  
  elevenLabs: {
    apiKey: process.env.ELEVENLABS_API_KEY || '',
    voiceId: process.env.ELEVENLABS_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL', // Default to Bella voice
    baseUrl: 'https://api.elevenlabs.io/v1',
    optimizedSettings: {
      stability: 0.5, // Faster generation
      similarityBoost: 0.75,
      style: 0.0, // Disable style for speed
    },
  },
  
  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '5242880', 10), // Reduced to 5MB for faster uploads
    allowedMimeTypes: ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/webm', 'audio/ogg'],
    uploadDir: process.env.UPLOAD_DIR || './uploads',
  },
  
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10), // Reduced to 1 minute
    max: parseInt(process.env.RATE_LIMIT_MAX || '200', 10), // Increased limit for development
    skipSuccessfulRequests: true, // Don't count successful requests towards limit
  },
  
  cors: {
    allowedOrigins: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
  },
  
  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
};