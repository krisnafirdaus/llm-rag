import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';
import { ErrorResponse } from '../types';
import { logger } from '../utils/logger';

export const validateRequest = (schema: z.ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    // In express, req.body is undefined if express.json() is not parsing correctly, or `{}` if empty
    const payload = req.body && Object.keys(req.body).length > 0 ? req.body : {};
    
    const parseResult = schema.safeParse(payload);

    if (!parseResult.success) {
      logger.warn({ payload, errors: parseResult.error.issues }, 'Validation error on request');
      const errorMessage = parseResult.error.issues[0]?.message || 'Invalid request payload';
      return res.status(400).json({ error: errorMessage } as ErrorResponse);
    }

    // Attach validated data back to the request for safer downstream use
    req.body = parseResult.data;
    next();
  };
};
