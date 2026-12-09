import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { openApiDocument } from './config/openapi.js';
import { logger } from './config/logger.js';
import { errorHandler } from './middlewares/error-handler.js';
import { apiRouter } from './routes/api-routes.js';

export function createApp(
  origins = process.env.CORS_ORIGIN ??
    'http://localhost:5173,http://localhost:8080',
  { logHttpRequests = true } = {},
) {
  const app = express();
  app.use(
    helmet({
      contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
    }),
  );
  app.use(
    cors({
      origin: origins
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    }),
  );
  if (logHttpRequests) app.use(pinoHttp({ logger }));
  app.use(express.json({ limit: '5mb' }));
  app.get('/api/v1/openapi.json', (_req, res) => res.json(openApiDocument));
  app.use(
    '/api/docs',
    swaggerUi.serve,
    swaggerUi.setup(null, {
      swaggerOptions: { url: '/api/v1/openapi.json', validatorUrl: null },
    }),
  );
  app.use('/api/v1', apiRouter);
  app.use(errorHandler);
  return app;
}
