import express from 'express';
import conversationRoutes from './conversation.routes';

const router = express.Router();

// Mount conversation routes
router.use('/conversation', conversationRoutes);

// API info endpoint
router.get('/', (req, res) => {
  res.json({
    success: true,
    data: {
      name: 'Soul Yatri API',
      version: '1.0.0',
      description: 'Conversational emotional support agent backend',
      endpoints: {
        'POST /api/conversation/text': 'Text-based conversation',
        'POST /api/conversation/audio': 'Audio-based conversation (STT → AI → TTS)',
        'GET /api/conversation/health': 'Health check for all services',
        'GET /api/conversation/voices': 'Get available TTS voices',
        'GET /api/conversation/audio/:filename': 'Serve generated audio files'
      }
    }
  });
});

export default router;