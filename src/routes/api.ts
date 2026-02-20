import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { RetrievalService } from '../services/retrievalService';
import { LLMService } from '../services/llmService';
import { AnswerRequest, ErrorResponse, AnswerResponse } from '../types';
import { logger } from '../utils/logger';
import { validateRequest } from '../middleware/validateRequest';
import { LLMUnavailableError } from '../utils/errors';
import { MIN_QUESTION_LENGTH } from '../config';

export const createApiRoutes = (retrievalService: RetrievalService, llmService: LLMService): Router => {
  const router = Router();

  // Define input validation schema
  const AnswerRequestSchema = z.object({
    question: z.string().trim().min(MIN_QUESTION_LENGTH, `Question must be at least ${MIN_QUESTION_LENGTH} characters long.`)
  });

  // v1 versioned route
  router.post('/v1/answer', validateRequest(AnswerRequestSchema), async (req: Request, res: Response) => {
    try {
      const { question } = req.body as AnswerRequest;

      // 2. Retrieval Step
      const contextDocs = await retrievalService.retrieveDocuments(question);

      // 3. Generation Step
      const result = await llmService.generateAnswer(question, contextDocs);

      // 4. Return Output
      return res.status(200).json(result as AnswerResponse);
    } catch (error: unknown) {
      if (error instanceof LLMUnavailableError) {
        logger.warn({ err: error }, 'LLM provider unavailable');
        return res.status(503).json({ error: 'The AI generation service is temporarily unavailable. Please try again later.' } as ErrorResponse);
      }
      logger.error({ err: error }, 'Unhandled error in /api/v1/answer route');
      return res.status(500).json({ error: 'Internal server error occurred while processing your request.' } as ErrorResponse);
    }
  });

  return router;
};
