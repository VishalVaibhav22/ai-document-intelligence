const { z } = require('zod');

// Fail fast at startup instead of crashing later with a confusing error.
const envSchema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  JWT_SECRET: z.string().min(10, 'JWT_SECRET must be at least 10 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),

  GEMINI_API_KEY: z.string().min(1, 'GEMINI_API_KEY is required'),
  EMBEDDING_MODEL: z.string().default('gemini-embedding-001'),
  EMBEDDING_DIMENSION: z.coerce.number().default(768),
  VECTOR_TOP_K: z.coerce.number().default(20),
  KEYWORD_TOP_K: z.coerce.number().default(20),
  RRF_K: z.coerce.number().default(60),
  SEMANTIC_WEIGHT: z.coerce.number().default(0.7),
  KEYWORD_WEIGHT: z.coerce.number().default(0.3),

  LLM_MODEL: z.string().default('gemini-3.5-flash-lite'),
  LLM_TEMPERATURE: z.coerce.number().default(0.1),
  LLM_MAX_OUTPUT_TOKENS: z.coerce.number().default(1024),
  CONTEXT_TOP_K: z.coerce.number().default(6),
  CONTEXT_TOKEN_BUDGET: z.coerce.number().default(4000),
  MIN_SIMILARITY: z.coerce.number().default(0.5),

  // Optional. When set, uploads are processed by a separate BullMQ worker
  // (processor.js). When unset (e.g. on Vercel), they are processed inline
  // by the API itself, so no Redis is needed.
  REDIS_URL: z.string().optional(),

  // Only needed when the frontend is served from a different origin than
  // the API (local dev without the Vite proxy, Docker). On Vercel both are
  // on the same domain.
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const fields = JSON.stringify(parsed.error.flatten().fieldErrors);
  console.error('Invalid environment variables:', fields);
  // Thrown rather than process.exit so serverless platforms log the reason.
  throw new Error(`Invalid environment variables: ${fields}`);
}

module.exports = parsed.data;
