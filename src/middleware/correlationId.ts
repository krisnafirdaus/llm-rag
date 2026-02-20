import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

/** Attaches a `X-Request-Id` header to every request for log correlation. */
export const correlationId = (req: Request, res: Response, next: NextFunction): void => {
  const id = (req.headers['x-request-id'] as string) || randomUUID();
  req.headers['x-request-id'] = id;
  res.setHeader('X-Request-Id', id);
  next();
};
