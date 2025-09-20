import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import path from 'path';
import { config } from './config/index';
import { logger } from './utils/logger';
import { errorHandler } from './middleware/error';
import { rateLimitMiddleware } from './middleware/rateLimit';
import routes from './routes/index';

class App {
  public app: express.Application;

  constructor() {
    this.app = express();
    this.initializeMiddlewares();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  private initializeMiddlewares(): void {
    // Disable X-Powered-By header for better performance
    this.app.disable('x-powered-by');

    // Security middleware
    this.app.use(helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" }
    }));

    // CORS configuration
    this.app.use(cors({
      origin: config.cors.allowedOrigins,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'Accept']
    }));

    // Compression with aggressive settings for better speed
    this.app.use(compression({
      level: 6, // Balance between compression ratio and speed
      threshold: 1024, // Only compress responses larger than 1KB
    }));

    // Rate limiting
    this.app.use(rateLimitMiddleware);

    // Request logging - only in development for better performance
    if (config.server.env === 'development') {
      this.app.use(morgan('combined', {
        stream: {
          write: (message) => logger.info(message.trim())
        }
      }));
    }

    // Body parsing with optimized settings
    this.app.use(express.json({ 
      limit: '10mb',
      strict: true, // Only parse objects and arrays
      type: 'application/json'
    }));
    this.app.use(express.urlencoded({ 
      extended: true, 
      limit: '10mb',
      parameterLimit: 50 // Limit URL parameters for security and performance
    }));

    // Health check endpoint (before routes)
    this.app.get('/health', (req, res) => {
      res.json({
        success: true,
        data: {
          status: 'healthy',
          timestamp: new Date().toISOString(),
          uptime: process.uptime(),
          version: '1.0.0'
        }
      });
    });
  }

  private initializeRoutes(): void {
    // Serve static audio files
    this.app.use('/api/audio', express.static(path.join(process.cwd(), 'uploads/generated-audio'), {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.mp3')) {
          res.setHeader('Content-Type', 'audio/mpeg');
        }
        res.setHeader('Cache-Control', 'public, max-age=3600'); // Cache for 1 hour
      }
    }));

    // Mount API routes
    this.app.use('/api', routes);

    // 404 handler
    this.app.use('*', (req, res) => {
      res.status(404).json({
        success: false,
        error: {
          message: 'Endpoint not found',
          code: 'ENDPOINT_NOT_FOUND',
          path: req.originalUrl,
          method: req.method
        }
      });
    });
  }

  private initializeErrorHandling(): void {
    this.app.use(errorHandler);
  }

  public listen(): void {
    const port = config.server.port;
    
    this.app.listen(port, () => {
      logger.info('🚀 Soul Yatri Backend Server Started', {
        port,
        env: config.server.env,
        pid: process.pid,
        timestamp: new Date().toISOString()
      });

      // Log configuration (without sensitive data)
      logger.info('Server Configuration', {
        port,
        environment: config.server.env,
        corsOrigins: config.cors.allowedOrigins,
        uploadDir: config.upload.uploadDir,
        maxFileSize: `${Math.round(config.upload.maxFileSize / 1024 / 1024)}MB`,
        rateLimit: `${config.rateLimit.max} requests per ${config.rateLimit.windowMs / 1000}s`,
        geminiModel: config.ai.gemini.model,
        hasGeminiKey: !!config.ai.gemini.apiKey,
        hasElevenLabsKey: !!config.elevenLabs.apiKey
      });
    });

    // Graceful shutdown
    process.on('SIGTERM', this.gracefulShutdown);
    process.on('SIGINT', this.gracefulShutdown);
  }

  private gracefulShutdown = (signal: string): void => {
    logger.info(`Received ${signal}. Starting graceful shutdown...`);
    
    // Close server
    process.exit(0);
  };
}

export default App;