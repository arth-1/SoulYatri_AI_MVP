import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { GeminiService, ConversationContext } from '../services/gemini.service';
import { ElevenLabsSTTService } from '../services/elevenlabs-stt.service';
import { ElevenLabsTTSService } from '../services/elevenlabs-tts.service';
import { conversationHistoryService } from '../services/conversation-history.service';
import { logger } from '../utils/logger';
import { asyncHandler } from '../middleware/error';
import { cleanupUploadedFile } from '../middleware/upload';
import fs from 'fs';
import path from 'path';

export class ConversationController {
  private geminiService: GeminiService;
  private sttService: ElevenLabsSTTService;
  private ttsService: ElevenLabsTTSService;

  constructor() {
    this.geminiService = new GeminiService();
    this.sttService = new ElevenLabsSTTService();
    this.ttsService = new ElevenLabsTTSService();
  }

  // Text-based conversation endpoint
  textConversation = asyncHandler(async (req: Request, res: Response) => {
    const { message, sessionId, conversationHistory, emotionalState } = req.body;
    const currentSessionId = sessionId || uuidv4();

    logger.info('Processing text conversation', {
      sessionId: currentSessionId,
      messageLength: message.length,
      hasHistory: !!conversationHistory?.length,
      emotionalState
    });

    try {
      // Get conversation history from storage if not provided
      const historyFromStorage = conversationHistoryService.getConversationContext(currentSessionId, 10);
      const finalHistory = conversationHistory || historyFromStorage;

      // Add user message to history
      const userMessage = conversationHistoryService.addMessage(currentSessionId, {
        role: 'user',
        content: message,
      });

      // Prepare conversation context
      const context: ConversationContext = {
        userMessage: message,
        conversationHistory: finalHistory,
        emotionalState,
        sessionId: currentSessionId
      };

      // Generate AI response, follow-up questions, and assess emotional state in parallel
      const [aiResponse, followUpQuestions, detectedEmotionalState] = await Promise.all([
        this.geminiService.generateResponse(context),
        this.geminiService.generateFollowUpQuestions(context),
        emotionalState 
          ? Promise.resolve(emotionalState)
          : this.geminiService.assessEmotionalState(message)
      ]);

      // Add AI response to history
      const assistantMessage = conversationHistoryService.addMessage(currentSessionId, {
        role: 'assistant',
        content: aiResponse.message,
        emotionalTone: aiResponse.emotionalTone,
      });

      // Update emotional context
      conversationHistoryService.updateEmotionalContext(currentSessionId, detectedEmotionalState);

      const response = {
        success: true,
        data: {
          sessionId: currentSessionId,
          response: {
            message: aiResponse.message,
            emotionalTone: aiResponse.emotionalTone,
            confidence: aiResponse.confidence
          },
          followUpQuestions,
          detectedEmotionalState,
          conversationHistory: conversationHistoryService.getConversationContext(currentSessionId),
          messageIds: {
            userMessageId: userMessage.id,
            assistantMessageId: assistantMessage.id
          }
        }
      };

      logger.info('Text conversation completed successfully', {
        sessionId: currentSessionId,
        emotionalTone: aiResponse.emotionalTone,
        responseLength: aiResponse.message.length
      });

      res.json(response);

    } catch (error) {
      logger.error('Error in text conversation', {
        sessionId: currentSessionId,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  });

  // Audio-based conversation endpoint (complete flow: audio → text → AI → audio)
  audioConversation = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const uploadedFile = req.file;
    const { sessionId, conversationHistory, emotionalState, voiceId, responseFormat = 'audio' } = req.body;
    const currentSessionId = sessionId || uuidv4();

    if (!uploadedFile) {
      res.status(400).json({
        success: false,
        error: { message: 'Audio file is required', code: 'MISSING_AUDIO' }
      });
      return;
    }

    logger.info('Processing audio conversation', {
      sessionId: currentSessionId,
      fileName: uploadedFile.filename,
      fileSize: uploadedFile.size,
      hasHistory: !!conversationHistory?.length,
      responseFormat
    });

    let userAudioPath: string | undefined;
    let generatedAudioPath: string | undefined;

    try {
      userAudioPath = uploadedFile.path;

      // Step 1: Validate audio file
      const validation = await this.sttService.validateAudioFile(userAudioPath);
      if (!validation.isValid) {
        throw new Error(`Invalid audio file: ${validation.error}`);
      }

      // Step 2: Convert speech to text
      const sttResult = await this.sttService.transcribeAudio(userAudioPath, currentSessionId);
      
      if (!sttResult.transcript || sttResult.transcript.trim().length === 0) {
        res.status(400).json({
          success: false,
          error: { 
            message: 'No speech detected in audio file', 
            code: 'NO_SPEECH_DETECTED' 
          }
        });
        return;
      }

      logger.info('Speech-to-text completed', {
        sessionId: currentSessionId,
        transcript: sttResult.transcript,
        confidence: sttResult.confidence
      });

      // Step 3: Prepare conversation context
      const context: ConversationContext = {
        userMessage: sttResult.transcript,
        conversationHistory,
        emotionalState,
        sessionId: currentSessionId
      };

      // Step 4: Generate AI response and assess emotional state in parallel
      const [aiResponse, detectedEmotionalState] = await Promise.all([
        this.geminiService.generateResponse(context),
        emotionalState 
          ? Promise.resolve(emotionalState) 
          : this.geminiService.assessEmotionalState(sttResult.transcript)
      ]);

      let audioUrl: string | undefined;
      let audioFilePath: string | undefined;

      // Step 5: Start TTS and follow-up questions in parallel
      const ttsPromise = (responseFormat === 'audio' || responseFormat === 'both') 
        ? this.ttsService.synthesizeSpeech({
            text: aiResponse.message,
            emotionalTone: aiResponse.emotionalTone,
            voiceId,
            sessionId: currentSessionId
          })
        : Promise.resolve(null);

      const followUpPromise = this.geminiService.generateFollowUpQuestions(context);

      const [ttsResult, followUpQuestions] = await Promise.all([ttsPromise, followUpPromise]);

      if (ttsResult) {
        generatedAudioPath = ttsResult.audioFilePath;
        const fileName = path.basename(ttsResult.audioFilePath);
        audioUrl = `/api/audio/${fileName}`;
        audioFilePath = ttsResult.audioFilePath;
      }

      const response = {
        success: true,
        data: {
          sessionId: currentSessionId,
          userInput: {
            transcript: sttResult.transcript,
            confidence: sttResult.confidence,
            language: sttResult.language,
            duration: sttResult.duration
          },
          response: {
            message: aiResponse.message,
            emotionalTone: aiResponse.emotionalTone,
            confidence: aiResponse.confidence,
            ...(audioUrl && { audioUrl }),
            ...(audioFilePath && { audioFilePath })
          },
          followUpQuestions,
          detectedEmotionalState,
          conversationHistory: [
            ...(conversationHistory || []),
            { role: 'user' as const, content: sttResult.transcript },
            { role: 'assistant' as const, content: aiResponse.message }
          ]
        }
      };

      logger.info('Audio conversation completed successfully', {
        sessionId: currentSessionId,
        transcript: sttResult.transcript,
        emotionalTone: aiResponse.emotionalTone,
        responseLength: aiResponse.message.length,
        hasAudio: !!audioUrl
      });

      res.json(response);

    } catch (error) {
      logger.error('Error in audio conversation', {
        sessionId: currentSessionId,
        fileName: uploadedFile?.filename,
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      // Clean up generated audio file on error
      if (generatedAudioPath) {
        await this.ttsService.deleteAudioFile(generatedAudioPath);
      }

      throw error;

    } finally {
      // Always clean up uploaded audio file
      if (userAudioPath) {
        cleanupUploadedFile(userAudioPath);
      }
    }
  });

  // Health check endpoint
  healthCheck = asyncHandler(async (req: Request, res: Response) => {
    const { service = 'all' } = req.query;

    logger.info('Health check requested', { service });

    const results: Record<string, any> = {};

    try {
      if (service === 'all' || service === 'gemini') {
        // Simple check for Gemini - try to generate a basic response
        const testContext: ConversationContext = {
          userMessage: 'Hello, this is a health check.'
        };
        const testResponse = await this.geminiService.generateResponse(testContext);
        results.gemini = {
          status: testResponse.message ? 'healthy' : 'unhealthy',
          responseLength: testResponse.message.length
        };
      }

      if (service === 'all' || service === 'elevenlabs-stt') {
        results.elevenLabsSTT = await this.sttService.healthCheck();
      }

      if (service === 'all' || service === 'elevenlabs-tts') {
        results.elevenLabsTTS = await this.ttsService.healthCheck();
      }

      const allHealthy = Object.values(results).every(result => result.status === 'healthy');

      res.status(allHealthy ? 200 : 503).json({
        success: true,
        data: {
          status: allHealthy ? 'healthy' : 'unhealthy',
          timestamp: new Date().toISOString(),
          services: results
        }
      });

    } catch (error) {
      logger.error('Health check failed', {
        service,
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      res.status(503).json({
        success: false,
        error: {
          message: 'Health check failed',
          code: 'HEALTH_CHECK_FAILED',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  });

  // Get available voices
  getVoices = asyncHandler(async (req: Request, res: Response) => {
    try {
      const voices = await this.ttsService.getAvailableVoices();
      
      res.json({
        success: true,
        data: {
          voices,
          defaultVoiceId: this.ttsService.getOutputDirectory() // This should be fixed to return default voice ID
        }
      });

    } catch (error) {
      logger.error('Error fetching voices', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  });

  // Serve audio files
  serveAudio = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { filename } = req.params;
    
    if (!filename) {
      res.status(400).json({
        success: false,
        error: { message: 'Filename is required', code: 'MISSING_FILENAME' }
      });
      return;
    }
    
    const audioDir = this.ttsService.getOutputDirectory();
    const filePath = path.join(audioDir, filename);

    // Security check - ensure file is within the audio directory
    const resolvedPath = path.resolve(filePath);
    const resolvedAudioDir = path.resolve(audioDir);
    
    if (!resolvedPath.startsWith(resolvedAudioDir)) {
      res.status(403).json({
        success: false,
        error: { message: 'Access denied', code: 'ACCESS_DENIED' }
      });
      return;
    }

    if (!fs.existsSync(filePath)) {
      res.status(404).json({
        success: false,
        error: { message: 'Audio file not found', code: 'FILE_NOT_FOUND' }
      });
      return;
    }

    // Set appropriate headers
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=3600'); // Cache for 1 hour

    // Stream the file
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);

    fileStream.on('error', (error) => {
      logger.error('Error streaming audio file', {
        filename,
        error: error.message
      });
      if (!res.headersSent) {
        res.status(500).json({
          success: false,
          error: { message: 'Error streaming audio', code: 'STREAMING_ERROR' }
        });
      }
    });
  });

  // Get conversation history
  getConversationHistory = asyncHandler(async (req: Request, res: Response) => {
    const { sessionId } = req.params;
    
    if (!sessionId) {
      res.status(400).json({
        success: false,
        error: { message: 'Session ID is required', code: 'MISSING_SESSION_ID' }
      });
      return;
    }

    try {
      const conversation = conversationHistoryService.getConversation(sessionId);
      
      if (!conversation) {
        res.status(404).json({
          success: false,
          error: { message: 'Conversation not found', code: 'CONVERSATION_NOT_FOUND' }
        });
        return;
      }

      res.json({
        success: true,
        data: conversation
      });
    } catch (error) {
      logger.error('Error retrieving conversation history', {
        sessionId,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      
      res.status(500).json({
        success: false,
        error: { message: 'Failed to retrieve conversation history', code: 'HISTORY_RETRIEVAL_ERROR' }
      });
    }
  });

  // Get all conversation sessions
  getAllConversations = asyncHandler(async (req: Request, res: Response) => {
    try {
      const sessions = conversationHistoryService.getAllSessions();
      
      res.json({
        success: true,
        data: {
          sessions: sessions.map(session => ({
            sessionId: session.sessionId,
            messageCount: session.messages.length,
            lastMessage: session.messages[session.messages.length - 1],
            createdAt: session.createdAt,
            updatedAt: session.updatedAt,
            emotionalContext: session.emotionalContext
          })),
          totalSessions: sessions.length
        }
      });
    } catch (error) {
      logger.error('Error retrieving all conversations', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      
      res.status(500).json({
        success: false,
        error: { message: 'Failed to retrieve conversations', code: 'CONVERSATIONS_RETRIEVAL_ERROR' }
      });
    }
  });

  // Delete conversation
  deleteConversation = asyncHandler(async (req: Request, res: Response) => {
    const { sessionId } = req.params;
    
    if (!sessionId) {
      res.status(400).json({
        success: false,
        error: { message: 'Session ID is required', code: 'MISSING_SESSION_ID' }
      });
      return;
    }

    try {
      const deleted = conversationHistoryService.deleteConversation(sessionId);
      
      if (!deleted) {
        res.status(404).json({
          success: false,
          error: { message: 'Conversation not found', code: 'CONVERSATION_NOT_FOUND' }
        });
        return;
      }

      res.json({
        success: true,
        data: { message: 'Conversation deleted successfully' }
      });
    } catch (error) {
      logger.error('Error deleting conversation', {
        sessionId,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      
      res.status(500).json({
        success: false,
        error: { message: 'Failed to delete conversation', code: 'DELETION_ERROR' }
      });
    }
  });

  // Get conversation statistics
  getConversationStats = asyncHandler(async (req: Request, res: Response) => {
    try {
      const stats = conversationHistoryService.getStats();
      
      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      logger.error('Error retrieving conversation stats', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      
      res.status(500).json({
        success: false,
        error: { message: 'Failed to retrieve stats', code: 'STATS_RETRIEVAL_ERROR' }
      });
    }
  });
}