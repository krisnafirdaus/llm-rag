import request from 'supertest';
import { createServer } from '../src/server';
import { AnswerResponse, ErrorResponse } from '../src/types';
import { RetrievalService } from '../src/services/retrievalService';
import { LLMService } from '../src/services/llmService';
import { mockDocuments } from '../src/data/mockData';
import { LLMUnavailableError } from '../src/utils/errors';
import { Express } from 'express';

describe('POST /api/v1/answer', () => {
  let app: Express;

  beforeEach(() => {
    app = createServer(new RetrievalService(mockDocuments), new LLMService());
  });

  it('should return a 400 error if "question" is missing', async () => {
    const res = await request(app)
      .post('/api/v1/answer')
      .send({});

    expect(res.status).toBe(400);
    const body = res.body as ErrorResponse;
    expect(body.error).toBeDefined();
  });

  it('should return a 400 error if "question" is too short', async () => {
    const res = await request(app)
      .post('/api/v1/answer')
      .send({ question: 'Hi' }); // less than 5 characters

    expect(res.status).toBe(400);
    expect((res.body as ErrorResponse).error).toMatch(/at least 5/i);
  });

  it('should return a successfully retrieved context and fallback mock answer', async () => {
    // Note: Depends on Mock Mode being active without OPENAI_API_KEY
    const res = await request(app)
      .post('/api/v1/answer')
      .send({ question: 'How high can a small structure be?' });

    expect(res.status).toBe(200);
    const body = res.body as AnswerResponse;
    expect(body.answer).toBeDefined();
    expect(body.sources).toBeInstanceOf(Array);

    // We expect some sources because it mentions 'small structure'
    expect(body.sources.length).toBeGreaterThan(0);
    expect(body.sources[0].title).toBeDefined();
    expect(body.sources[0].snippet).toBeDefined();
  });

  it('should handle "no documents found" scenario gracefully', async () => {
    // Send a question completely unrelated to building regulations
    const res = await request(app)
      .post('/api/v1/answer')
      .send({ question: 'What is the recipe for chocolate chip cookies?' });

    expect(res.status).toBe(200);
    const body = res.body as AnswerResponse;
    expect(body.answer).toMatch(/I'm sorry/i);
    expect(body.sources).toHaveLength(0);
  });

  it('should return a 503 error if the LLM provider is unavailable', async () => {
    const failingLlmService = new LLMService();
    jest.spyOn(failingLlmService, 'generateAnswer').mockRejectedValue(new LLMUnavailableError("Simulated LLM Failure"));

    const failingApp = createServer(new RetrievalService(mockDocuments), failingLlmService);

    const res = await request(failingApp)
      .post('/api/v1/answer')
      .send({ question: 'How high can a small structure be?' });

    expect(res.status).toBe(503);
    const body = res.body as ErrorResponse;
    expect(body.error).toMatch(/temporarily unavailable/i);
  });

  it('should return 200 with status ok from the health endpoint', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});
