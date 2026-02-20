# LLM-RAG Mock API

A minimal "RAG-like" Q&A API built with **Node.js**, **TypeScript**, and **Express**.

## Approach

I chose **Node.js + TypeScript + Express** (Option A, preferred) for its well-understood ecosystem, first-class async support, and fast iteration speed. The architecture follows a clean service-layer pattern: a `RetrievalService` handles document scoring using TF-IDF + Porter stemming, and an `LLMService` handles OpenAI integration with automatic mock fallback when no key is present. All cross-cutting concerns (validation, rate limiting, security headers, logging, correlation IDs) are applied as Express middleware before any business logic runs. This keeps routes thin and every layer independently testable.

This project implements a versioned `POST /api/v1/answer` endpoint that accepts a user question, retrieves the most relevant excerpts from a pre-defined building regulations corpus using keyword frequency scoring with Porter stemming, and generates an answer via OpenAI (or a built-in mock fallback).

## Features

- **Document Retrieval:** TF-IDF-style token frequency scoring with **Porter stemming** over 10 English regulation excerpts — plurals/conjugations ("structures" → "structure") match correctly.
- **LLM Integration:** Connects to OpenAI (`gpt-4o-mini`) for answer generation. Automatically falls back to a mock response when no `OPENAI_API_KEY` is present.
- **Validation & Security:** Zod-powered reusable validation middleware, `helmet` for HTTP security headers, and `express-rate-limit` to throttle abuse (100 req / 15 min per IP).
- **Granular Error Responses:** Distinguishes `400 Bad Request` (validation), `503 Service Unavailable` (LLM provider down), and `500 Internal Server Error` (unexpected bugs).
- **Correlation IDs:** Every request is tagged with a `X-Request-Id` UUID (honoring one passed in by the caller), present on all logs and response headers—enabling end-to-end trace correlation.
- **Structured Logging:** `pino` for high-throughput JSON logging in production; `pino-pretty` for human-readable output in development.
- **Full TypeScript:** Complete static typing on request/response contracts, domain models, and services.
- **Docker Ready:** Multi-stage Dockerfile (build → minimal production image).

---

## Project Architecture

```
src/
├── index.ts              # Entry point — loads env, starts HTTP server
├── server.ts             # Express app factory — middleware chain, routes, global error handler
├── data/
│   └── mockData.ts       # 10 in-memory building regulation excerpts
├── types/
│   └── index.ts          # Shared TypeScript interfaces (Document, AnswerRequest, AnswerResponse, …)
├── middleware/
│   ├── correlationId.ts  # Attaches X-Request-Id to all requests for log tracing
│   └── validateRequest.ts# Generic Zod schema validation middleware → 400 on failure
├── routes/
│   └── api.ts            # POST /api/answer — orchestrates retrieval + generation
├── services/
│   ├── retrievalService.ts # Keyword scoring / TF-IDF retrieval, returns top-K docs
│   └── llmService.ts       # OpenAI integration + mock fallback; throws LLMUnavailableError on failure
└── utils/
    ├── errors.ts           # LLMUnavailableError (statusCode 503) — typed error hierarchy
    └── logger.ts           # Pino logger instance (pretty dev / JSON prod)
```

Request lifecycle:
```
POST /api/v1/answer
  → correlationId middleware (attach X-Request-Id)
  → rate limiter
  → helmet headers
  → Zod validation middleware  (400 on fail)
  → RetrievalService.retrieveDocuments()  (TF-IDF + Porter stemming → top 3)
  → LLMService.generateAnswer()  (OpenAI | mock fallback)
  → 200 { answer, sources[] }
```

---

## Prerequisites

- Node.js v18+
- npm
- Docker (optional)

---

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Optional: set OPENAI_API_KEY in .env to enable real LLM responses.
# Without it the app runs in Mock Mode automatically.
# Optional: set LOG_LEVEL to control log verbosity (trace|debug|info|warn|error|fatal, default: info)
```

---

## Running

```bash
# Development (auto-reload + pino-pretty logs)
npm run dev

# Production (standard JSON logs)
npm start

# Build TypeScript to dist/
npm run build

# Docker
docker-compose up --build
```

Server starts at `http://localhost:3000` (configurable via `PORT` env var).

---

## API

### `POST /api/v1/answer`

```bash
curl -X POST http://localhost:3000/api/v1/answer \
  -H "Content-Type: application/json" \
  -d '{"question": "How high can a small structure be?"}'
```

**200 Response:**
```json
{
  "answer": "Small structures can have a maximum height of 4 meters and a maximum area of 50m².",
  "sources": [
    {
      "title": "Model Building Code (MBC)",
      "section": "Section 12: Small Structures",
      "page": 14,
      "snippet": "Small structures (e.g., sheds, detached garages) are freestanding buildings..."
    }
  ]
}
```

**Error Responses:**

| Status | Scenario |
|---|---|
| `400` | Missing or too-short `question` field |
| `500` | Unexpected internal server error |
| `503` | LLM provider (OpenAI) unavailable |

---

## Running Tests

```bash
npm test
```

18 test cases across 4 suites (`api.test.ts`, `retrievalService.test.ts`, `llmService.test.ts`, `validateRequest.test.ts`) — covering validation middleware in isolation, retrieval accuracy (including Porter stemming), mock generation, no-document fallback, LLM error propagation, and the `/health` endpoint.

---

## Design Decisions & Trade-offs

### 1. Keyword TF-IDF vs Embedding-Based Retrieval
A simple token frequency score (splitting on whitespace, filtering stop words) was chosen over semantic embeddings deliberately. **Trade-off:** it's fast, transparent, zero-cost, and contains zero infrastructure dependencies—ideal for a mock dataset of 10 documents where semantic nuance doesn't matter much. In production, swapping to vector embeddings (OpenAI `text-embedding-3-small` + Pinecone/PGVector) would capture synonyms and paraphrases that keyword matching misses entirely.

### 2. Mock Mode Fallback
Instead of crashing or returning an error when `OPENAI_API_KEY` is absent, the service silently enters mock mode. **Trade-off:** this massively simplifies local development and CI/CD (no secret needed to run tests), at the cost of mock answers being hardcoded keyword checks rather than intelligent responses.

### 3. `LLMUnavailableError` (503 vs 500)
LLM provider failures are semantically different from bugs in our code. A `503` signals to clients (and upstream load balancers) that the issue is transient and retryable—whereas a `500` implies a code defect. Separating these makes incident triage faster.

### 4. Correlation IDs
Every request carries an `X-Request-Id` that flows through logs. This is foundational for distributed tracing; even without a full tracing platform (Jaeger, Datadog APM), you can `grep` logs by request ID to reconstruct an end-to-end timeline.

### 5. Zod Validation Middleware
Instead of inlining validation in each route handler, validation is extracted into a reusable generic middleware `validateRequest(schema)`. This keeps routes thin and makes it trivial to add new validated routes without copy-pasting validation boilerplate.

---

## Limitations & Production Roadmap

| Area | Current State | Production Improvement |
|---|---|---|
| **Retrieval** | Token frequency scoring | Vector embeddings (OpenAI + Pinecone / PGVector) |
| **Data storage** | In-memory array | Document DB (PostgreSQL + pgvector) with migrations |
| **LLM calls** | Synchronous, single request | Queue-based (BullMQ / SQS) for high concurrency; streaming responses |
| **Caching** | None | Redis: cache answers for identical questions (TTL: 5–10 min) |
| **Auth** | None | JWT + API key scoping; route-level RBAC |
| **Observability** | Pino logs + correlation IDs | OpenTelemetry traces → Datadog / Grafana Tempo |
| **CI/CD** | None | GitHub Actions: lint → test → build → Docker push → deploy |
| **Scaling** | Single process | Stateless containers behind a load balancer; horizontal scaling |
| **Express version** | Express 5.x (RC) | Monitor for stable release; Express 5 is not yet officially stable but API-compatible |
| **API versioning** | `/api/v1/…` prefix | Use HTTP header versioning (`Accept: application/vnd.api+json;version=1`) for larger systems |
