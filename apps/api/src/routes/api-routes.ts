import { Router } from 'express';
import { extractController } from '../controllers/extraction-controller.js';

export const apiRouter = Router();

apiRouter.get('/health', (_request, response) => {
  response.json({ status: 'ok', service: 'asset-extractor-api', timestamp: new Date().toISOString() });
});

apiRouter.post('/extract', extractController);
