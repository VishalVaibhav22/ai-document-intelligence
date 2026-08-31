# DocIntel

> Multi-tenant AI document intelligence system for asking questions about private company documents.

DocIntel lets organizations upload PDF/TXT documents and ask natural-language questions about them.

Instead of sending whole documents to an LLM, the system follows:

**upload → process → chunk → embed → hybrid search → RAG → stream → citations**

Each organization's documents are isolated using tenant-aware queries.

---

## Features

- Multi-tenant organizations and JWT authentication
- PDF/TXT document upload
- Background document processing with BullMQ + Redis
- PDF text extraction and page-aware chunking
- Gemini embeddings with PostgreSQL + pgvector
- Semantic vector search
- PostgreSQL full-text keyword search
- Hybrid retrieval using Reciprocal Rank Fusion (RRF)
- Grounded RAG answers
- Server-Sent Events (SSE) for streamed responses
- Backend-generated document/page citations
- Document processing states: `UPLOADED`, `PROCESSING`, `READY`, `FAILED`
- Tenant isolation for documents and retrieval
- React frontend with document management and source-aware answers

---

## Architecture

<img src="docs/01-system-architecture.png" alt="System Architecture" width="350">

The backend has two processes:

- **API Server** — authentication, documents, retrieval, RAG, citations, and SSE
- **Document Processor** — extraction, chunking, embeddings, and document processing

Redis/BullMQ connects the two processes, while PostgreSQL + pgvector stores the application data and vectors.

---

## Document Processing

<img src="docs/02-document-processing.png" alt="Document Processing" width="260">

A document is uploaded and saved locally before a BullMQ job is created.

The processor then:

1. Extracts text
2. Splits it into chunks
3. Generates embeddings
4. Stores chunks and embeddings
5. Marks the document as `READY`

Processing failures move the document to `FAILED`.

---

## RAG Query Flow

<img src="docs/03-rag-query-flow.png" alt="RAG Query Flow" width="260">

When a user asks a question:

1. The question is embedded
2. Vector search finds semantically similar chunks
3. Keyword search finds exact-term matches
4. RRF combines the rankings
5. The best chunks are selected
6. A grounded prompt is sent to the LLM
7. The answer is streamed using SSE
8. Citation markers are validated by the backend

If the retrieved information is not relevant enough, the system returns the fixed string below, without calling the LLM:

```text
I couldn't find that in your documents.
```

---

## Tenant Isolation & Citations

<img src="docs/04-tenant-citation-flow.png" alt="Tenant Isolation and Citation Flow" width="200">

The organization ID comes from the authenticated user's JWT and is used for tenant-scoped queries.

The LLM does not generate filenames or page numbers. It only sees numbered passages such as `[1]` and `[2]`.

The backend then maps those markers to the real document, page, and snippet stored in the database.

---

## Why Hybrid Search?

Vector search is useful when the question and document use different wording.

Example:

Question: *"How much vacation time do employees receive?"*

Document: *"Employees are entitled to 24 days of annual leave."*

Keyword search is better for exact terms such as:

- `ERR_4021`
- `SKU-8472`
- `ABC123`

DocIntel combines both retrieval methods using Reciprocal Rank Fusion (RRF) instead of directly adding their raw scores.

---

## Tech Stack

### Backend

- **Node.js + Express** — API server
- **PostgreSQL** — main database
- **Prisma** — database access
- **pgvector** — vector storage and similarity search
- **Redis + BullMQ** — background document processing
- **Gemini** — embeddings and LLM generation
- **pdfjs-dist** — PDF text extraction
- **Multer** — file uploads
- **Zod** — validation
- **JWT + bcryptjs** — authentication

### Frontend

- **React + Vite**
- **React Router**
- **TanStack Query**
- **Tailwind CSS**
- **Lucide React**

### Infrastructure

- **Docker Compose** — Postgres, Redis, API, processor, and frontend in one command

---

## API

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create organization + owner |
| POST | `/api/auth/login` | Login and receive JWT |
| GET | `/api/auth/me` | Get current user |
| GET | `/api/organizations/me` | Get current organization |
| POST | `/api/documents` | Upload PDF/TXT |
| GET | `/api/documents` | List organization documents |
| GET | `/api/documents/:id` | Get document details |
| DELETE | `/api/documents/:id` | Delete document |
| POST | `/api/documents/:id/retry` | Retry failed document |
| POST | `/api/search` | Authenticated retrieval/debug endpoint |
| POST | `/api/query` | RAG query with SSE streaming |
| GET | `/health` | Health check |

---

## Screenshots

### Document Details

<img src="docs/company-document-details.png" alt="Document Details" width="650">

### RAG Answer + Citations

<img src="docs/company-rag-answer-citations.png" alt="RAG Answer and Citations" width="650">

---

## Project Structure

```text
backend/
├── prisma/
├── src/
│   ├── config/
│   ├── controllers/
│   ├── db/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── queue/
│   ├── utils/
│   └── validators/
├── Dockerfile
├── processor.js
└── server.js

frontend/
├── src/
│   ├── components/
│   ├── context/
│   ├── hooks/
│   ├── pages/
│   └── services/
└── Dockerfile

docs/
├── 01-system-architecture.png
├── 02-document-processing.png
├── 03-rag-query-flow.png
├── 04-tenant-citation-flow.png
├── company-document-details.png
└── company-rag-answer-citations.png

docker-compose.yml
```

---

## Running Locally

### Docker (quickest way to start)

Requires Docker and a Gemini API key.

```bash
cp .env.example .env
```

Fill in `JWT_SECRET`, `GEMINI_API_KEY`, and a `POSTGRES_PASSWORD` in `.env`, then:

```bash
docker compose up -d
```

This starts Postgres (with pgvector), Redis, the API server, the document processor, and the frontend, and applies database migrations automatically. The frontend is at `http://localhost:5173`, the API at `http://localhost:3000`.

### Manual Setup

#### Requirements

- Node.js 20+
- PostgreSQL with pgvector
- Redis
- Gemini API key

#### Backend

```bash
cd backend
npm install
```

Create `.env` from `.env.example` and configure:

```env
DATABASE_URL=...
JWT_SECRET=...
GEMINI_API_KEY=...
REDIS_URL=redis://localhost:6379
```

Run Prisma:

```bash
npm run prisma:migrate
npm run prisma:generate
npm run prisma:seed
```

Start the API server:

```bash
npm run dev
```

Start the document processor in another terminal:

```bash
npm run processor:dev
```

#### Frontend

```bash
cd frontend
npm install
npm run dev
```

Set:

```env
VITE_API_URL=http://localhost:3000
```

---

## Demo Flow

```text
Register
   ↓
Upload company document
   ↓
Document is processed
   ↓
Document becomes READY
   ↓
Ask a question
   ↓
Hybrid retrieval
   ↓
Grounded answer streams in
   ↓
Open the cited source
```

Example:

Question: *"How many annual leave days does a full-time employee receive?"*

The system retrieves the relevant chunks, generates a grounded answer, and shows the source document and page.

For a question that is not supported by the uploaded documents:

```text
I couldn't find that in your documents.
```

---

## License

MIT — see [LICENSE](LICENSE).
