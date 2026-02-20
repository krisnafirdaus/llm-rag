export interface Document {
  id: string;
  title: string;
  section: string;
  page: number;
  text: string;
}

export interface AnswerRequest {
  question: string;
}

export interface SourceSnippet {
  title: string;
  section: string;
  page: number;
  snippet: string;
}

export interface AnswerResponse {
  answer: string;
  sources: SourceSnippet[];
}

export interface ErrorResponse {
  error: string;
}
