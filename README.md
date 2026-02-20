# LLM-RAG Mock API

A minimal "RAG-like" Q&A API built with Node.js, TypeScript, and Express.

This project implements an API endpoint that takes a user query, retrieves relevant information from a small pre-defined German building regulations corpus, and generates an answer, optionally using OpenAI.

## Features

- **Document Retrieval:** Simple keyword and token-based scoring to find relevant mock text snippets.
- **LLM Integration:** Connects to OpenAI (`gpt-3.5-turbo`) to generate answers based purely on the retrieved context. 
- **Mock Mode Fallback:** Automatically drops into a mock response mode if no `OPENAI_API_KEY` is provided, ideal for offline development and testing.
- **Validation:** Uses `zod` for request payload validation.
- **Typescript:** Full static typing.

## Prerequisites

- Node.js (v16+ recommended)
- npm or yarn

## Setup Instructions

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Environment Variables:**
   Copy the `.env.example` file to `.env`:
   ```bash
   cp .env.example .env
   ```
   *Optional:* Add your real `OPENAI_API_KEY` to the `.env` file if you wish to test with the actual LLM. If left blank, the app will run in Mock Mode.

## Running the Application

**Development Mode (auto-reloads on file changes):**
```bash
npm run dev
```

**Production/Standard Mode:**
```bash
npm start
```
The server will start at `http://localhost:3000` (or your configured `PORT`).

## Testing the API

Send a `POST` request to `/api/answer` with a JSON payload containing a `question`.

**Example Request:**
```bash
curl -X POST http://localhost:3000/api/answer \
-H "Content-Type: application/json" \
-d '{"question":"How high can a small structure be?"}'
```

**Example Response:**
```json
{
  "answer": "small structures (Kleinbauten) can have a maximum height of 4 meters (or 3.5m depending on the distance to the boundary) and a maximum area of 50 m². They must only have one floor.",
  "sources": [
    {
      "title": "Bauordnung (BauO)",
      "snippet": "Kleinbauten... dürfen eine maximale Höhe von 4m...",
      "score": 2
    },
    ...
  ]
}
```

## Running Tests

Integration tests are written using `Jest` and `supertest`.

```bash
npm run test
```

## Design Decisions

1. **Express & TypeScript:** Chosen per the exercise preference for Option A (Node.js). Provides a lightweight yet strictly typed foundation.
2. **Simple Retrieval Engine:** Used a naive implementation of term frequency indexing directly on arrays, focusing on English query to German query mapping purely for the sake of the mock test scenario over engineering a complex vector DB since the corpus size is trivial.
3. **Zod Validation:** Ensures payloads are strictly checked before they hit business logic, separating concerns cleanly.
4. **Mock Mode Fallback:** Implemented to allow reviewers and testers to verify routing, API structure, retrieval, and error handling without needing to share API keys.
5. **Separation of Concerns:** Split logic into `/routes`, `/services`, and `/data` to loosely decouple the API handler from LLM integration or Retrieval operations.

## Limitations & Production Improvements

If this were to evolve into a production service:
- **Vector Database (Chroma/Pinecone/PGVector):** The current text frequency matching does not capture semantic meaning. We would swap the direct keyword match with embeddings-based retrieval.
- **Caching Layer:** Responses for frequent questions could be cached using Redis.
- **Authentication & Rate Limiting:** Adding JWT auth and limiting IP hits to prevent API abuse/cost over-runs.
- **Advanced chunking strategy:** Current data relies on pre-chunked mock blocks. We would need a systematic chunking strategy depending on file input types (PDF parsing, chunk overlaps).
- **Comprehensive Logging & TRacing:** Add Winston/Pino and possibly OpenTelemetry to track LLM response times explicitly.
