import { LLMService } from '../src/services/llmService';
import { Document } from '../src/types';
import { LLMUnavailableError } from '../src/utils/errors';

jest.mock('openai', () => {
  return {
    OpenAI: jest.fn().mockImplementation(() => {
      return {
        chat: {
          completions: {
            create: jest.fn().mockRejectedValue(new Error("Simulated OpenAI SDK Error"))
          }
        }
      };
    })
  };
});

describe('LLMService', () => {
  let llmService: LLMService;
  const originalEnv = process.env;

  const mockContextParams: Document[] = [
    {
      id: 'test-1',
      title: 'Test Document',
      section: 'Section 1',
      page: 1,
      text: 'A test document containing some test information about small structures.',
    }
  ];

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
    // Force Mock Mode for testing without API keys
    process.env.OPENAI_API_KEY = '';
    llmService = new LLMService();
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('should return a "not found" message if no context documents are provided', async () => {
    const response = await llmService.generateAnswer('What is a small structure?', []);
    expect(response.answer).toContain("I'm sorry");
    expect(response.sources.length).toBe(0);
  });

  it('should return a mock answer using provided context', async () => {
    const response = await llmService.generateAnswer('small structure', mockContextParams);
    
    // In mock mode it has hardcoded answers for certain keywords
    expect(response.answer).toContain('small structures can have a maximum height');
    expect(response.sources.length).toBe(1);
    expect(response.sources[0].title).toBe('Test Document');
  });
  
  it('should return a generic mock answer for unrecognized queries returning context', async () => {
    const response = await llmService.generateAnswer('generic question', mockContextParams);
    expect(response.answer).toContain('I have found some relevant documents');
    expect(response.sources.length).toBe(1);
  });

  it('should throw an LLMUnavailableError when OpenAI throws an error', async () => {
    // Override the "Mock Mode" enforcement to trigger the actual OpenAI path
    process.env.OPENAI_API_KEY = 'fake-key';
    const failLlmService = new LLMService();
    
    await expect(failLlmService.generateAnswer('some question', mockContextParams)).rejects.toThrow(LLMUnavailableError);
  });
});
