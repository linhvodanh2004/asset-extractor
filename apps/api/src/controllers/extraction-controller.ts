import type { RequestHandler } from 'express';
import { extractionRequestSchema } from '../schemas/extraction-schema.js';
import { runExtraction } from '../services/extraction-service.js';

export const extractController: RequestHandler = async (request, response, next) => {
  try {
    const parsed = extractionRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: 'Invalid extraction request.', details: parsed.error.flatten() });
      return;
    }
    response.json(await runExtraction(parsed.data));
  } catch (error) {
    next(error);
  }
};
