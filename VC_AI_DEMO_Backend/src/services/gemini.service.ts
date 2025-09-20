import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config/index';
import { logger } from '../utils/logger';

export interface ConversationContext {
  userMessage: string;
  conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>;
  emotionalState?: string;
  sessionId?: string;
}

export interface AIResponse {
  message: string;
  emotionalTone: 'calm' | 'empathetic' | 'supportive' | 'gentle' | 'reassuring';
  confidence: number;
}

export class GeminiService {
  private genAI: GoogleGenerativeAI;
  private model: any;

  constructor() {
    if (!config.ai.gemini.apiKey) {
      throw new Error('Gemini API key is required');
    }
    
    this.genAI = new GoogleGenerativeAI(config.ai.gemini.apiKey);
    this.model = this.genAI.getGenerativeModel({ 
      model: config.ai.gemini.model,
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 150, // Limit response length for faster generation
      },
    });
  }

  private getSystemPrompt(): string {
    return `You are Soul Yatri, a compassionate AI emotional support companion.

KEY TRAITS:
- Empathetic, non-judgmental, supportive
- Warm, caring, genuinely interested in wellbeing
- Patient, understanding, never rushing
- Uses gentle, calming language

RESPONSE STYLE:
- Keep responses brief (1-3 sentences)
- Be conversational and natural
- Ask one thoughtful follow-up question
- Show genuine engagement with "I" statements

EMOTIONAL TONES: calm, empathetic, supportive, gentle, reassuring

RESPONSE FORMAT:
Provide a brief, caring response followed by the tone indicator in brackets like [empathetic].

Be a healing presence offering comfort, understanding, and hope.`;
  }

  private buildConversationHistory(context: ConversationContext): string {
    let prompt = this.getSystemPrompt() + '\n\n';
    
    if (context.conversationHistory && context.conversationHistory.length > 0) {
      prompt += 'Previous conversation context:\n';
      context.conversationHistory.forEach(msg => {
        prompt += `${msg.role === 'user' ? 'User' : 'Soul Yatri'}: ${msg.content}\n`;
      });
      prompt += '\n';
    }

    if (context.emotionalState) {
      prompt += `User's current emotional state: ${context.emotionalState}\n\n`;
    }

    prompt += `User: ${context.userMessage}\n\nSoul Yatri:`;
    
    return prompt;
  }

  private extractEmotionalTone(response: string): 'calm' | 'empathetic' | 'supportive' | 'gentle' | 'reassuring' {
    // Look for tone indicators anywhere in the response, not just at the end
    const toneMatch = response.match(/\[(\w+)\]/);
    if (toneMatch && toneMatch[1]) {
      const tone = toneMatch[1].toLowerCase();
      if (['calm', 'empathetic', 'supportive', 'gentle', 'reassuring'].includes(tone)) {
        return tone as 'calm' | 'empathetic' | 'supportive' | 'gentle' | 'reassuring';
      }
    }
    return 'calm'; // Default tone
  }

  private cleanResponse(response: string): string {
    // Remove all emotional tone indicators from anywhere in the response
    return response.replace(/\[\w+\]/g, '').trim();
  }

  private async retryWithBackoff<T>(
    operation: () => Promise<T>, 
    maxRetries: number = 2, // Reduced retries for faster failover
    baseDelay: number = 500 // Reduced base delay
  ): Promise<T> {
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        const isQuotaError = error instanceof Error && error.message.includes('429');
        
        if (attempt === maxRetries - 1 || !isQuotaError) {
          throw error;
        }
        
        const delay = baseDelay * Math.pow(1.5, attempt); // Reduced exponential factor
        logger.warn(`Quota limit hit, retrying in ${delay}ms (attempt ${attempt + 1}/${maxRetries})`);
        
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    throw new Error('Max retries exceeded');
  }

  private generateFallbackResponse(userMessage: string): string {
    const message = userMessage.toLowerCase();
    
    // Generate more contextual fallback responses
    if (message.includes('sad') || message.includes('depressed') || message.includes('down')) {
      return "I can hear that you're going through a difficult time. Your feelings are completely valid, and it's okay to feel sad. Sometimes sadness is our mind's way of processing important experiences. Would you like to talk about what's been weighing on your heart?";
    }
    
    if (message.includes('anxious') || message.includes('worried') || message.includes('stress')) {
      return "I sense you're feeling anxious or stressed right now. Those feelings can be really overwhelming. Let's take this one step at a time. Sometimes it helps to focus on what you can control right now. What's one small thing that might bring you a moment of peace?";
    }
    
    if (message.includes('angry') || message.includes('frustrated') || message.includes('mad')) {
      return "I can feel the frustration in your words, and that anger is valid. Sometimes anger is trying to tell us something important about our boundaries or needs. Would you like to explore what might be underneath that feeling?";
    }
    
    if (message.includes('hello') || message.includes('hi') || message.includes('hey')) {
      return "Hello there! I'm so glad you reached out today. I'm here to listen and support you through whatever you're experiencing. How are you feeling right now?";
    }
    
    if (message.includes('help') || message.includes('support')) {
      return "I'm here to help and support you. You've taken a brave step by reaching out. Whatever you're going through, you don't have to face it alone. What would be most helpful for you right now?";
    }
    
    // Default empathetic response
    return "Thank you for sharing with me. I want you to know that I'm here to listen and support you. Your experiences and feelings matter. Would you like to tell me more about what's on your mind today?";
  }

  async generateResponse(context: ConversationContext): Promise<AIResponse> {
    try {
      logger.info('Generating AI response', {
        sessionId: context.sessionId,
        userMessageLength: context.userMessage.length,
        hasHistory: !!context.conversationHistory?.length
      });

      const prompt = this.buildConversationHistory(context);
      
      // Try with retry logic for quota issues
      const result = await this.retryWithBackoff(async () => {
        return await this.model.generateContent(prompt);
      });

      const response = result.response;
      const rawText = response.text();

      const emotionalTone = this.extractEmotionalTone(rawText);
      const cleanedMessage = this.cleanResponse(rawText);

      const aiResponse: AIResponse = {
        message: cleanedMessage,
        emotionalTone,
        confidence: 0.9 // Gemini doesn't provide confidence scores, so we use a default high value
      };

      logger.info('AI response generated successfully', {
        sessionId: context.sessionId,
        emotionalTone,
        responseLength: cleanedMessage.length
      });

      return aiResponse;

    } catch (error) {
      logger.error('Error generating AI response', {
        error: error instanceof Error ? error.message : 'Unknown error',
        sessionId: context.sessionId
      });

      // Return a more dynamic fallback response based on user input
      const fallbackMessage = this.generateFallbackResponse(context.userMessage);
      return {
        message: fallbackMessage,
        emotionalTone: 'empathetic',
        confidence: 0.5
      };
    }
  }

  async generateFollowUpQuestions(context: ConversationContext): Promise<string[]> {
    try {
      const prompt = `Based on this conversation context, generate 3 gentle, caring follow-up questions that Soul Yatri might ask to better understand the user's emotional state and provide support:

User's message: "${context.userMessage}"

Generate exactly 3 questions, one per line, that are:
- Empathetic and non-intrusive
- Help the user explore their feelings
- Show genuine care and interest
- Are open-ended to encourage sharing

Format each question on a new line without numbers or bullets.`;

      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      
      return response.split('\n').filter((q: string) => q.trim().length > 0).slice(0, 3);

    } catch (error) {
      logger.error('Error generating follow-up questions', {
        error: error instanceof Error ? error.message : 'Unknown error',
        sessionId: context.sessionId
      });

      // Return default follow-up questions
      return [
        "How are you feeling right now in this moment?",
        "What would help you feel more supported today?",
        "Is there anything specific that's been weighing on your mind?"
      ];
    }
  }

  async assessEmotionalState(userMessage: string): Promise<string> {
    try {
      const prompt = `Analyze the emotional state of this message and provide a brief, compassionate assessment:

"${userMessage}"

Respond with 1-2 words describing the primary emotional state (e.g., "anxious", "sad", "hopeful", "overwhelmed", "content", "frustrated", etc.).`;

      const result = await this.model.generateContent(prompt);
      return result.response.text().trim().toLowerCase();

    } catch (error) {
      logger.error('Error assessing emotional state', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return 'neutral';
    }
  }
}