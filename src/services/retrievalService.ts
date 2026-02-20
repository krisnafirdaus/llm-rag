import { Document } from '../types';
import { logger } from '../utils/logger';
import { RETRIEVAL_TOP_K } from '../config';
import { PorterStemmer } from 'natural';

export class RetrievalService {
  private documents: Document[];

  constructor(documents: Document[]) {
    this.documents = documents;
  }

  /**
   * TF-IDF-style retrieval with Porter stemming.
   * Stems both query terms and document text so plurals/conjugations
   * ("structures" → "structur", "setbacks" → "setback") match correctly.
   */
  public async retrieveDocuments(question: string, topK: number = RETRIEVAL_TOP_K): Promise<Document[]> {
    logger.info({ question }, 'Retrieving documents for question');

    // 1. Basic preprocessing: lower case + strip punctuation
    const lowerQ = question.toLowerCase();

    const stopWords = ['what', 'when', 'where', 'how', 'who', 'why', 'can', 'the', 'and', 'for', 'with', 'about', 'this', 'that'];
    const queryTerms = lowerQ
      .replace(/[^\p{L}\p{N}\s]/giu, '')
      .split(/\s+/)
      .filter(term => term.length > 2 && !stopWords.includes(term));

    // 2. Stem query terms using Porter stemmer
    const stemmedQueryTerms = [...new Set(queryTerms.map(t => PorterStemmer.stem(t)))];

    if (stemmedQueryTerms.length === 0) {
      logger.warn('Query yielded no valid terms after preprocessing. Using fallback simple search.');
      stemmedQueryTerms.push(lowerQ);
    }

    // 3. Score documents using stemmed text
    const scoredDocs = this.documents.map(doc => {
      // Pre-stem the document text as well for fair comparison
      const rawText = `${doc.title} ${doc.section} ${doc.text}`.toLowerCase();
      const stemmedText = rawText
        .replace(/[^\p{L}\p{N}\s]/giu, '')
        .split(/\s+/)
        .map(t => PorterStemmer.stem(t))
        .join(' ');

      let score = 0;
      stemmedQueryTerms.forEach(term => {
        const occurrences = stemmedText.split(term).length - 1;
        score += occurrences;
      });

      return { document: doc, score };
    });

    // 4. Filter and sort
    const relevantDocs = scoredDocs
      .filter(entry => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)
      .map(entry => entry.document);

    logger.info({ count: relevantDocs.length }, 'Retrieved relevant documents');
    return relevantDocs;
  }
}
