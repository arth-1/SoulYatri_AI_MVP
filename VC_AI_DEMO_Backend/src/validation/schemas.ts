import Joi from 'joi';

export const conversationSchemas = {
  textConversation: Joi.object({
    message: Joi.string().required().min(1).max(2000),
    sessionId: Joi.string().optional().uuid(),
    conversationHistory: Joi.array().optional().items(
      Joi.object({
        role: Joi.string().valid('user', 'assistant').required(),
        content: Joi.string().required().max(2000)
      })
    ).max(20), // Limit conversation history to last 20 messages
    emotionalState: Joi.string().optional().max(100)
  }),

  audioConversation: Joi.object({
    sessionId: Joi.string().optional().uuid(),
    conversationHistory: Joi.array().optional().items(
      Joi.object({
        role: Joi.string().valid('user', 'assistant').required(),
        content: Joi.string().required().max(2000)
      })
    ).max(20),
    emotionalState: Joi.string().optional().max(100),
    voiceId: Joi.string().optional(),
    responseFormat: Joi.string().valid('audio', 'text', 'both').default('audio')
  }),

  healthCheck: Joi.object({
    service: Joi.string().valid('gemini', 'elevenlabs-stt', 'elevenlabs-tts', 'all').default('all')
  })
};