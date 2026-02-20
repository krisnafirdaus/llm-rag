/**
 * Thrown when the LLM provider call fails (e.g. network error, invalid key).
 * Should surface as HTTP 503 so clients can distinguish "our bug" from
 * a downstream provider outage.
 */
export class LLMUnavailableError extends Error {
  public readonly statusCode = 503;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = 'LLMUnavailableError';
    if (cause instanceof Error) {
      this.stack = `${this.stack}\nCaused by: ${cause.stack}`;
    }
  }
}
