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

  REDIS_URL: z.string().default('redis://localhost:6379'),

  CORS_ORIGIN: z.string().default('http://localhost:5173'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

module.exports = parsed.data;
