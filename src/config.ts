/**
 * Central configuration module.
 * All tunable knobs live here — never hardcode values in service/route files.
 */

// Retrieval
export const RETRIEVAL_TOP_K = 3;

// Rate Limiting
export const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
export const RATE_LIMIT_MAX = 100; // requests per window per IP

// LLM
export const LLM_MODEL = 'gpt-4o-mini';
export const LLM_TEMPERATURE = 0.1;
export const LLM_TIMEOUT_MS = 30_000;

// Validation
export const MIN_QUESTION_LENGTH = 5;
