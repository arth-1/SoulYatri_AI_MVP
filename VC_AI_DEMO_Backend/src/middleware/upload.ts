import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config/index';
import { logger } from '../utils/logger';

// Ensure upload directory exists
const uploadDir = config.upload.uploadDir;
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  logger.info('Created upload directory', { path: uploadDir });
}

// Storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}_${uuidv4().substring(0, 8)}`;
    const extension = path.extname(file.originalname);
    cb(null, `audio_${uniqueSuffix}${extension}`);
  }
});

// File filter
const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // Check MIME type
  if (config.upload.allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    logger.warn('File upload rejected - invalid MIME type', {
      filename: file.originalname,
      mimetype: file.mimetype,
      allowedTypes: config.upload.allowedMimeTypes
    });
    cb(new Error(`Invalid file type. Allowed types: ${config.upload.allowedMimeTypes.join(', ')}`));
  }
};

// Multer configuration
export const audioUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.upload.maxFileSize,
    files: 1 // Only one file at a time
  }
});

// Cleanup function for temporary files
export const cleanupUploadedFile = (filePath: string): void => {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      logger.info('Cleaned up uploaded file', { filePath });
    }
  } catch (error) {
    logger.error('Error cleaning up uploaded file', {
      filePath,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
};

// Cleanup old uploaded files (older than 1 hour)
export const cleanupOldUploads = (): void => {
  try {
    const files = fs.readdirSync(uploadDir);
    const maxAge = 60 * 60 * 1000; // 1 hour in milliseconds
    let deletedCount = 0;

    for (const file of files) {
      const filePath = path.join(uploadDir, file);
      const stats = fs.statSync(filePath);
      
      if (Date.now() - stats.mtime.getTime() > maxAge) {
        fs.unlinkSync(filePath);
        deletedCount++;
      }
    }

    if (deletedCount > 0) {
      logger.info('Cleaned up old uploaded files', { deletedCount });
    }

  } catch (error) {
    logger.error('Error cleaning up old uploads', {
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
};

// Schedule cleanup every hour
setInterval(cleanupOldUploads, 60 * 60 * 1000);