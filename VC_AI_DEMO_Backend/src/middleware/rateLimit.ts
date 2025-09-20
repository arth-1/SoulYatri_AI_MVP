import { RateLimiterMemory } from 'rate-limiter-flexible';
import { Request, Response, NextFunction } from 'express';
import { config } from '../config/index';
import { logger } from '../utils/logger';

// Create rate limiter
const rateLimiter = new RateLimiterMemory({
  points: config.rateLimit.max, // Number of requests
  duration: config.rateLimit.windowMs / 1000, // Per duration in seconds
});

export const rateLimitMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await rateLimiter.consume(req.ip || 'anonymous');
    next();
  } catch (rejRes: any) {
    const remainingPoints = rejRes?.remainingPoints || 0;
    const msBeforeNext = rejRes?.msBeforeNext || 0;

    logger.warn('Rate limit exceeded', {
      ip: req.ip,
      path: req.path,
      method: req.method,
      remainingPoints,
      msBeforeNext
    });

    res.status(429).json({
      success: false,
      error: {
        message: 'Too many requests',
        code: 'RATE_LIMIT_EXCEEDED',
        retryAfter: Math.round(msBeforeNext / 1000)
      }
    });
  }
};