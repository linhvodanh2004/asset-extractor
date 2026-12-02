import { createApp } from './app.js';
import { logger } from './config/logger.js';

const port = Number(process.env.PORT ?? 3000);
createApp().listen(port, () => logger.info({ port }, 'Asset extractor API listening'));
