import { RetrievalService } from '../src/services/retrievalService';
import { mockDocuments } from '../src/data/mockData';

describe('RetrievalService', () => {
  let retrievalService: RetrievalService;

  beforeEach(() => {
    retrievalService = new RetrievalService(mockDocuments);
  });

  it('should retrieve relevant documents based on keywords', async () => {
    const docs = await retrievalService.retrieveDocuments('How high can a small structure be?');
    expect(docs.length).toBeGreaterThan(0);
    // Should match "Small Structures"
    expect(docs[0].section).toContain('Small Structures');
  });

  it('should return multiple documents up to topK', async () => {
    const docs = await retrievalService.retrieveDocuments('setback', 2);
    expect(docs.length).toBeLessThanOrEqual(2);
    expect(docs[0].text.toLowerCase()).toContain('setback');
  });

  it('should fallback gracefully when no keywords match but still find matching simple words if present', async () => {
    // A word directly in the mock doc: "ventilation" or just passing "ventilation"
    const docs = await retrievalService.retrieveDocuments('ventilation');
    expect(docs.length).toBeGreaterThan(0);
    expect(docs[0].text.toLowerCase()).toContain('ventilation');
  });

  it('should return an empty array for completely unrelated queries', async () => {
    const docs = await retrievalService.retrieveDocuments('chocolate chip cookies recipe');
    expect(docs.length).toBe(0);
  });

  it('should match plural/conjugated forms via Porter stemming', async () => {
    // "structures" (plural) → stemmed to "structur" which matches "structure" in the doc
    const docsPlural = await retrievalService.retrieveDocuments('structures');
    const docsSingular = await retrievalService.retrieveDocuments('structure');
    // Both should find something
    expect(docsPlural.length).toBeGreaterThan(0);
    expect(docsSingular.length).toBeGreaterThan(0);
    // And they should find the same top document
    expect(docsPlural[0].id).toBe(docsSingular[0].id);
  });
});
