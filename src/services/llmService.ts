import { OpenAI } from 'openai';
import { Document, SourceSnippet } from '../types';
import { logger } from '../utils/logger';

export class LLMService {
  private openai: OpenAI | null = null;
  private isMockMode: boolean = false;

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      logger.warn('No OPENAI_API_KEY found. Running LLM service in Mock Mode.');
      this.isMockMode = true;
    } else {
      this.openai = new OpenAI({ apiKey, timeout: 30000 }); // 30 second timeout
    }
  }

  public async generateAnswer(question: string, contextDocuments: Document[]): Promise<{ answer: string, sources: SourceSnippet[] }> {
    logger.info(`Generating answer for: "${question}" using ${contextDocuments.length} context documents.`);

    const sources: SourceSnippet[] = contextDocuments.map(doc => ({
      title: doc.title,
      section: doc.section,
      page: doc.page,
      snippet: doc.text
    }));

    if (contextDocuments.length === 0) {
      return {
        answer: "I'm sorry, I couldn't find any relevant building regulations to answer your question.",
        sources: []
      };
    }

    if (this.isMockMode) {
      return this.generateMockAnswer(question, contextDocuments, sources);
    }

    return this.generateOpenAIAnswer(question, contextDocuments, sources);
  }

  private async generateOpenAIAnswer(question: string, contextDocuments: Document[], sources: SourceSnippet[]): Promise<{ answer: string, sources: SourceSnippet[] }> {
    if (!this.openai) throw new Error("OpenAI client not initialized");

    const contextText = contextDocuments
      .map((doc, idx) => `[Document ${idx + 1}]:\nTitle: ${doc.title}\nSection: ${doc.section}\nText: ${doc.text}`)
      .join('\n\n');

    const systemPrompt = `You are a helpful AI assistant specialized in answering questions about building regulations (RAG).
You will be provided with a set of retrieved regulation documents.
Answer the user's question using ONLY the provided context.
If the answer cannot be found in the provided context, inform the user that you don't know the answer based on the available documents.
Always keep your answers concise and directly to the point. Respond in the same language as the question (mostly German or English).`;

    const userPrompt = `Context:\n${contextText}\n\nQuestion:\n${question}`;

    try {
      const completion = await this.openai.chat.completions.create({
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        model: 'gpt-3.5-turbo', // Using 3.5-turbo for speed and cost-efficiency in this exercise
        temperature: 0.1, // Low temperature for more factual answers
      });

      const answer = completion.choices[0]?.message?.content || "Sorry, an error occurred while generating the answer.";
      
      return { answer, sources };
    } catch (error: any) {
      logger.error('Error calling OpenAI API:', error);
      throw new Error(`Failed to generate answer: ${error.message}`);
    }
  }

  private generateMockAnswer(question: string, contextDocuments: Document[], sources: SourceSnippet[]): { answer: string, sources: SourceSnippet[] } {
    // Hardcoded mock logic for demonstration when no API key is present
    let mockAnswer = "Based on the provided regulations, ";
    
    const lowerQ = question.toLowerCase();
    
    if (lowerQ.includes('kleinbauten') || lowerQ.includes('small structure') || lowerQ.includes('high')) {
      mockAnswer += "small structures (Kleinbauten) can have a maximum height of 4 meters (or 3.5m depending on the distance to the boundary) and a maximum area of 50 m². They must only have one floor.";
    } else if (lowerQ.includes('abstand') || lowerQ.includes('distance')) {
      mockAnswer += "the basic boundary distance for main buildings is 5m, but can be reduced to 2m for small structures.";
    } else {
      mockAnswer += "I have found some relevant documents, please review the sources provided below.";
    }

    return { answer: mockAnswer, sources };
  }
}
