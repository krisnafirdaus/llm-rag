import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { logger } from './utils/logger';
import apiRoutes from './routes/api';

export const createServer = (): Express => {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());

  // Request Logging Middleware
  app.use((req: Request, res: Response, next: NextFunction) => {
    logger.info(`Received ${req.method} request to ${req.url}`);
    next();
  });

  // API Routes
  app.use('/api', apiRoutes);

  // Health check
  app.get('/health', (req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
  });

  // Global Error Handler
  app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    logger.error('Unhandled JSON/Middleware Error', err);
    res.status(500).json({ error: 'Internal Server Error' });
    next();
  });

  return app;
};
