import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import pinoHttp from 'pino-http';
import { logger } from './utils/logger';
import { correlationId } from './middleware/correlationId';
import { createApiRoutes } from './routes/api';
import { RetrievalService } from './services/retrievalService';
import { LLMService } from './services/llmService';
import { RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS } from './config';

export const createServer = (retrievalService: RetrievalService, llmService: LLMService): Express => {
  const app = express();

  // Correlation ID — must be first so all logs include the request ID
  app.use(correlationId);

  // Basic Security Headers
  app.use(helmet());

  // Rate Limiting
  const apiLimiter = rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MS,
    max: RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests from this IP, please try again later.' }
  });
  app.use('/api', apiLimiter);

  // General Middleware
  app.use(cors());
  app.use(express.json());

  // Request Logging Middleware using pino-http
  app.use(pinoHttp({ logger }));

  // API Routes
  app.use('/api', createApiRoutes(retrievalService, llmService));

  // Health check
  app.get('/health', (req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
  });

  // Global Error Handler
  app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
    logger.error({ err }, 'Unhandled JSON/Middleware Error');
    res.status(500).json({ error: 'Internal Server Error' });
  });

  return app;
};
