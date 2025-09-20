import express from 'express';
import { ConversationController } from '../controllers/conversation.controller';
import { validateRequest } from '../middleware/validation';
import { conversationSchemas } from '../validation/schemas';
import { audioUpload } from '../middleware/upload';

const router = express.Router();
const conversationController = new ConversationController();

// Text-based conversation
router.post(
  '/text',
  validateRequest(conversationSchemas.textConversation),
  conversationController.textConversation
);

// Audio-based conversation (full pipeline)
router.post(
  '/audio',
  audioUpload.single('audio'),
  conversationController.audioConversation
);

// Health check
router.get('/health', conversationController.healthCheck);

// Get available voices
router.get('/voices', conversationController.getVoices);

// Conversation history endpoints
router.get('/history', conversationController.getAllConversations);
router.get('/history/:sessionId', conversationController.getConversationHistory);
router.delete('/history/:sessionId', conversationController.deleteConversation);
router.get('/stats', conversationController.getConversationStats);

// Serve audio files
router.get('/audio/:filename', conversationController.serveAudio);

export default router;