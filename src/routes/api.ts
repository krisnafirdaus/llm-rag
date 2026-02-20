import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { RetrievalService } from '../services/retrievalService';
import { LLMService } from '../services/llmService';
import { ErrorResponse, AnswerResponse } from '../types';
import { logger } from '../utils/logger';

const router = Router();

// Initialize services
const retrievalService = new RetrievalService();
const llmService = new LLMService();

// Define input validation schema
const AnswerRequestSchema = z.object({
  question: z.string().trim().min(5, "Question must be at least 5 characters long.")
});

router.post('/answer', async (req: Request, res: Response) => {
  try {
    // 1. Validate Input
    // In express, req.body is undefined if express.json() is not parsing correctly, or `{}` if empty
    const payload = req.body && Object.keys(req.body).length > 0 ? req.body : {};
    const parseResult = AnswerRequestSchema.safeParse(payload);
    
    if (!parseResult.success) {
      logger.warn(`Invalid request payload: ${JSON.stringify(payload)}`);
      // Extract the first error message safely
      const errorMessage = parseResult.error.issues[0]?.message || 'Invalid request payload';
      return res.status(400).json({ error: errorMessage } as ErrorResponse);
    }

    const { question } = parseResult.data;

    // 2. Retrieval Step
    const contextDocs = await retrievalService.retrieveDocuments(question);

    // 3. Generation Step
    const result = await llmService.generateAnswer(question, contextDocs);

    // 4. Return Output
    return res.status(200).json(result as AnswerResponse);
  } catch (error: any) {
    logger.error('Unhandled error in /api/answer route', error);
    return res.status(500).json({ error: 'Internal server error occurred while processing your request.' } as ErrorResponse);
  }
});

export default router;
