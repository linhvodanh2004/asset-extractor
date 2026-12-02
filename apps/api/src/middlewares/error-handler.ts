import type { ErrorRequestHandler } from 'express';
import { UrlFetchError } from '../services/fetch-error.js';
import { logger } from '../config/logger.js';

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof UrlFetchError) {
    res.status(error.statusCode).json({ error: error.message });
    return;
  }
  if (error.type === 'entity.too.large') {
    res.status(413).json({ error: 'JSON body exceeds 5 MiB.' });
    return;
  }
  if (error.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Malformed JSON.' });
    return;
  }
  logger.error({ err: error }, 'Unhandled API error');
  res.status(500).json({ error: 'Unexpected server error.' });
};
