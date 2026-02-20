import request from 'supertest';
import { createServer } from '../src/server';
import { AnswerResponse, ErrorResponse } from '../src/types';

describe('POST /api/answer', () => {
  const app = createServer();

  it('should return a 400 error if "question" is missing', async () => {
    const res = await request(app)
      .post('/api/answer')
      .send({});
      
    expect(res.status).toBe(400);
    const body = res.body as ErrorResponse;
    expect(body.error).toBeDefined();
  });

  it('should return a 400 error if "question" is too short', async () => {
    const res = await request(app)
      .post('/api/answer')
      .send({ question: 'Hi' }); // less than 5 characters
      
    expect(res.status).toBe(400);
    expect((res.body as ErrorResponse).error).toMatch(/at least 5/i);
  });

  it('should return a successfully retrieved context and fallback mock answer', async () => {
    // Note: Depends on Mock Mode being active without OPENAI_API_KEY
    const res = await request(app)
      .post('/api/answer')
      .send({ question: 'How high can a small structure be?' });
      
    expect(res.status).toBe(200);
    const body = res.body as AnswerResponse;
    expect(body.answer).toBeDefined();
    expect(body.sources).toBeInstanceOf(Array);
    
    // We expect some sources because it mentions 'small structure' (Kleinbauten)
    expect(body.sources.length).toBeGreaterThan(0);
    expect(body.sources[0].title).toBeDefined();
    expect(body.sources[0].snippet).toBeDefined();
  });

  it('should handle "no documents found" scenario gracefully', async () => {
    // Send a question completely unrelated to building regulations
    const res = await request(app)
      .post('/api/answer')
      .send({ question: 'What is the recipe for chocolate chip cookies?' });
      
    expect(res.status).toBe(200);
    const body = res.body as AnswerResponse;
    expect(body.answer).toMatch(/I'm sorry/i);
    expect(body.sources).toHaveLength(0);
  });
});
