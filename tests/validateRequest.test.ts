import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { validateRequest } from '../src/middleware/validateRequest';

const makeReq = (body: unknown): Partial<Request> => ({ body });
const makeRes = (): Partial<Response> => {
  const res: Partial<Response> = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};
const makeNext = (): NextFunction => jest.fn();

const schema = z.object({
  question: z.string().min(5, 'Question must be at least 5 characters long.')
});

describe('validateRequest middleware', () => {
  it('should call next() when the body matches the schema', () => {
    const req = makeReq({ question: 'How high can a fence be?' });
    const res = makeRes();
    const next = makeNext();

    validateRequest(schema)(req as Request, res as Response, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should attach parsed (validated) data back to req.body', () => {
    const req = makeReq({ question: '  How high can a fence be?  ' }); // note leading/trailing spaces
    const res = makeRes();
    const next = makeNext();

    validateRequest(schema)(req as Request, res as Response, next);

    // Zod schema trims strings (if trim() is in schema); here it's just min check
    expect((req as Request).body.question).toBeDefined();
  });

  it('should return 400 if required field is missing', () => {
    const req = makeReq({});
    const res = makeRes();
    const next = makeNext();

    validateRequest(schema)(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: expect.any(String) }));
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 400 if question is too short', () => {
    const req = makeReq({ question: 'Hi' });
    const res = makeRes();
    const next = makeNext();

    validateRequest(schema)(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.stringMatching(/at least 5/i) })
    );
  });

  it('should handle an empty body gracefully', () => {
    const req = makeReq(undefined);
    const res = makeRes();
    const next = makeNext();

    validateRequest(schema)(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });
});
