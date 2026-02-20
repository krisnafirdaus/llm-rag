import { Document } from '../types';
import { mockDocuments } from '../data/mockData';
import { logger } from '../utils/logger';

export class RetrievalService {
  /**
   * Simple TF-IDF like retrieval based on keyword matching.
   * Ranks documents based on how many terms from the question appear in the text.
   */
  public async retrieveDocuments(question: string, topK: number = 3): Promise<Document[]> {
    logger.info(`Retrieving documents for question: "${question}"`);
    
    // 1. Basic preprocessing: lower case
    const lowerQ = question.toLowerCase();

    // Map common English test terms to German corpus terms for this exercise
    const searchTerms: string[] = [];
    
    if (lowerQ.includes('small') || lowerQ.includes('structure')) searchTerms.push('kleinbauten');
    if (lowerQ.includes('high') || lowerQ.includes('height')) searchTerms.push('höhe');
    if (lowerQ.includes('distance') || lowerQ.includes('boundary')) searchTerms.push('abstand');
    if (lowerQ.includes('roof')) searchTerms.push('dach');
    if (lowerQ.includes('parking')) searchTerms.push('parkplätze');
    if (lowerQ.includes('noise')) searchTerms.push('lärm');
    if (lowerQ.includes('fence') || lowerQ.includes('wall')) searchTerms.push('einfriedungen');

    // Extract terms directly from the query too (excluding short words)
    const queryTerms = lowerQ
      .replace(/[^\p{L}\p{N}\säöüß]/giu, '')
      .split(/\s+/)
      .filter(term => term.length > 3);

    const allTermsToSearch = [...new Set([...searchTerms, ...queryTerms])];

    if (allTermsToSearch.length === 0) {
      logger.warn('Query yielded no valid terms after preprocessing. Using fallback simple search.');
      allTermsToSearch.push(lowerQ);
    }

    // 2. Score documents
    const scoredDocs = mockDocuments.map(doc => {
      let score = 0;
      const text = `${doc.title} ${doc.section} ${doc.text}`.toLowerCase();
      
      allTermsToSearch.forEach(term => {
        // Simple term frequency logic without word boundaries to handle German compounds
        // e.g. "kleinbauten" inside a longer word, or simple matching 
        // using split trick to count occurrences
        const occurrences = text.split(term).length - 1;
        score += occurrences;
      });

      return { document: doc, score };
    });

    // 3. Filter and sort
    const relevantDocs = scoredDocs
      .filter(entry => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)
      .map(entry => entry.document);

    logger.info(`Retrieved ${relevantDocs.length} relevant documents.`);
    return relevantDocs;
  }
}
