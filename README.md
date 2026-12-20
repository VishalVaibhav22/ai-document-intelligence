# DocIntel

> Multi-tenant AI document intelligence system for asking questions about private company documents.

DocIntel lets organizations upload PDF/TXT documents and ask natural-language questions about them.

Instead of sending whole documents to an LLM, the system follows:

**upload → process → chunk → embed → hybrid search → RAG → stream → citations**

Each organization's documents are isolated using tenant-aware queries.

Runs as a single Vercel project (static React frontend + one serverless Express function, backed by Neon Postgres) or locally with Docker Compose.

<img src="docs/demo-rag-answer-citations.png" alt="DocIntel answering a question with page-level citations" width="750">

---

## Features

- Multi-tenant organizations and JWT authentication
- PDF/TXT document upload (up to 4 MB)
- Background document processing: inline after the upload response on Vercel (`waitUntil`), or a BullMQ + Redis worker when `REDIS_URL` is set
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

The backend can run in two modes, chosen by whether `REDIS_URL` is set:

- **Inline mode (Vercel, default)**: the API accepts the upload, responds `202`, and processes the document in the same function invocation using `waitUntil`. No Redis or worker process is needed.
- **Queue mode (Docker)**: the **API Server** enqueues a BullMQ job and a separate **Document Processor** handles extraction, chunking and embeddings, with retries and backoff.

PostgreSQL + pgvector stores the application data, the uploaded file bytes, and the vectors.

### Vercel deployment

<img src="docs/05-vercel-deployment.png" alt="Vercel Deployment Architecture" width="650">

[vercel.json](vercel.json) defines two [Vercel services](https://vercel.com/docs/services) in one project:

| Service | Root | Framework | Public path |
|---|---|---|---|
| `frontend` | `frontend/` | Vite | `/` (everything not matched below; client-side routes fall back to `index.html`) |
| `backend` | `backend/` | Express (entrypoint `src/app.js`) | `/api/*` and `/health` |

The backend receives the original path (`/api/documents`), so the Express routes are unchanged. The browser calls `/api` on the same domain, so there is no CORS setup and the demo has one URL. The services don't call each other server-to-server, so no service bindings are needed.

---

## Document Processing

<img src="docs/02-document-processing.png" alt="Document Processing" width="260">

A document is uploaded and its bytes are stored in Postgres (`document_files`), so no persistent disk is needed. Processing then starts, either inline or through a BullMQ job.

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
- **Redis + BullMQ** — optional background worker (Docker / long-running servers)
- **@vercel/functions** — `waitUntil` for inline processing on Vercel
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

- **Vercel** — static frontend + serverless API function
- **Neon** — serverless Postgres with pgvector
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

### Documents

<img src="docs/demo-documents-list.png" alt="Documents list" width="650">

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
│   ├── queue/        # dispatch.js picks inline vs BullMQ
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
├── 05-vercel-deployment.png
├── company-document-details.png
├── company-rag-answer-citations.png
├── demo-documents-list.png
├── demo-rag-answer-citations.png
└── sample-documents/  # fictional handbook PDF for demos

docker-compose.yml
vercel.json
```

---

## Deploy to Vercel

You need a GitHub repo of this project, a [Vercel](https://vercel.com) account, and a [Gemini API key](https://aistudio.google.com/apikey).

1. **Import the repo** in Vercel (*Add New → Project*). Keep the **Root Directory** as the repo root; [vercel.json](vercel.json) defines the `frontend` and `backend` services and their routing.
2. **Add a database.** In the project, open *Storage → Create Database → Neon* (free tier) and connect it. This sets `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (used for migrations). pgvector is available on Neon and is enabled by the migrations.
3. **Add environment variables** (*Settings → Environment Variables*):

   | Name | Value |
   |---|---|
   | `JWT_SECRET` | a long random string |
   | `GEMINI_API_KEY` | your Gemini API key |

   Leave `REDIS_URL` and `VITE_API_URL` unset.
4. **Create the tables.** Once, and again after any schema change, run the migrations from your machine against Neon (copy the connection strings from the Neon dashboard or *Settings → Environment Variables*):

   ```bash
   cd backend
   DATABASE_URL="<neon pooled url>" DATABASE_URL_UNPOOLED="<neon direct url>" npm run prisma:deploy
   DATABASE_URL="<neon pooled url>" npm run prisma:seed   # optional: demo@example.com / password123
   ```
5. **Deploy.** Vercel builds both services; the backend's `postinstall` generates the Prisma client.

Then open the deployment URL, sign in, upload [docs/sample-documents/brightpath-employee-handbook.pdf](docs/sample-documents/brightpath-employee-handbook.pdf) and ask, for example:

- *"How many annual leave days does a full-time employee get, and how many can be carried forward?"*
- *"What does ERR_4021 mean?"* (exact-term match through keyword search)
- *"What is the capital of France?"* (returns the "couldn't find" answer)

**Limits on Vercel:** uploads are capped at 4 MB (Vercel's request body limit is 4.5 MB), and document processing must finish within the function's 60-second limit, which is plenty for typical PDFs.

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
- Gemini API key
- Redis (optional; only for the BullMQ worker)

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
# optional: set it to use the BullMQ worker instead of inline processing
# REDIS_URL=redis://localhost:6379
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

Without `REDIS_URL`, the API processes uploads itself (same as on Vercel). If you set `REDIS_URL`, start the document processor in another terminal:

```bash
npm run processor:dev
```

#### Frontend

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server proxies `/api` to `http://localhost:3000`, so no frontend env is needed. Set `VITE_API_URL` only if the API is on another domain.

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
