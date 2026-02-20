export interface Document {
  id: string;
  title: string;
  section: string;
  page: number;
  text: string;
}

export interface SourceSnippet {
  title: string;
  section: string;
  page: number;
  snippet: string;
}

/** Request body for POST /api/answer */
export interface AnswerRequest {
  question: string;
}

export interface AnswerResponse {
  answer: string;
  sources: SourceSnippet[];
}

export interface ErrorResponse {
  error: string;
}
