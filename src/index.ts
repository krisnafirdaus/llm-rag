import dotenv from 'dotenv';
// Load environment variables before initializing the server
dotenv.config();

import { createServer } from './server';
import { logger } from './utils/logger';

const PORT = process.env.PORT || 3000;

const startServer = () => {
  const app = createServer();

  app.listen(PORT, () => {
    logger.info(`Server is running on port ${PORT}`);
    
    if (!process.env.OPENAI_API_KEY) {
      logger.warn('⚠️ OPENAI_API_KEY is missing. Application will run smoothly using Mock Mode for generation.');
    } else {
      logger.info('✅ OPENAI_API_KEY loaded. LLM Integration is active.');
    }
  });
};

startServer();
