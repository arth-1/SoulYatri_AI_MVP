import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export interface ApiError extends Error {
  statusCode?: number;
  code?: string;
  details?: any;
}

export const errorHandler = (
  error: ApiError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  logger.error('API Error', {
    error: error.message,
    stack: error.stack,
    statusCode: error.statusCode,
    code: error.code,
    path: req.path,
    method: req.method,
    body: req.body,
    query: req.query,
    params: req.params
  });

  // Default error
  let statusCode = error.statusCode || 500;
  let message = error.message || 'Internal server error';
  let code = error.code || 'INTERNAL_ERROR';

  // Handle specific error types
  if (error.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
  } else if (error.message.includes('API key')) {
    statusCode = 401;
    code = 'AUTHENTICATION_ERROR';
    message = 'Invalid API configuration';
  } else if (error.message.includes('rate limit')) {
    statusCode = 429;
    code = 'RATE_LIMIT_ERROR';
  } else if (error.message.includes('timeout')) {
    statusCode = 408;
    code = 'TIMEOUT_ERROR';
  }

  // Send error response
  res.status(statusCode).json({
    success: false,
    error: {
      message,
      code,
      ...(process.env.NODE_ENV === 'development' && {
        stack: error.stack,
        details: error.details
      })
    }
  });
};

export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};