import App from './app';
import { logger } from './utils/logger';
import { config } from './config/index';

// Validate required environment variables
function validateEnvironment(): void {
  const required = ['GEMINI_API_KEY', 'ELEVENLABS_API_KEY'];
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    logger.error('Missing required environment variables', { missing });
    console.error('❌ Missing required environment variables:');
    missing.forEach(key => console.error(`   - ${key}`));
    console.error('\nPlease check your .env file and ensure all required variables are set.');
    process.exit(1);
  }
}

// Initialize application
async function bootstrap(): Promise<void> {
  try {
    logger.info('🌟 Initializing Soul Yatri Backend...');
    
    // Validate environment
    validateEnvironment();
    
    // Create and start the application
    const app = new App();
    app.listen();
    
  } catch (error) {
    logger.error('Failed to start application', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });
    
    console.error('❌ Failed to start Soul Yatri Backend:');
    console.error(error instanceof Error ? error.message : 'Unknown error');
    process.exit(1);
  }
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Promise Rejection', {
    reason: reason instanceof Error ? reason.message : reason,
    stack: reason instanceof Error ? reason.stack : undefined,
    promise
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception', {
    error: error.message,
    stack: error.stack
  });
  
  console.error('❌ Uncaught Exception:', error.message);
  process.exit(1);
});

// Start the application
bootstrap();