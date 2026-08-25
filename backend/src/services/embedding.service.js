const { GoogleGenAI } = require('@google/genai');
const env = require('../config/env');

const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

const BATCH_SIZE = 64;
const MAX_RETRIES = 3;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Gemini only auto-normalizes embeddings at their native 3072 dimensions.
// Since we truncate to 768, we normalize to unit length ourselves so
// cosine distance behaves correctly.
function normalize(vector) {
  const magnitude = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
  return vector.map((value) => value / magnitude);
}

function isTransientError(err) {
  // No status means a network-level failure. 429 and 5xx are worth retrying;
  // anything else (bad request, bad API key, etc.) is a permanent failure.
  return err.status === undefined || err.status === 429 || err.status >= 500;
}

async function embedTexts(texts) {
  let lastError;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await ai.models.embedContent({
        model: env.EMBEDDING_MODEL,
        contents: texts,
        config: { outputDimensionality: env.EMBEDDING_DIMENSION },
      });

      return response.embeddings.map((embedding) => normalize(embedding.values));
    } catch (err) {
      lastError = err;

      if (!isTransientError(err) || attempt === MAX_RETRIES) {
        throw err;
      }

      await sleep(500 * attempt);
    }
  }

  throw lastError;
}

async function embedOne(text) {
  const [embedding] = await embedTexts([text]);
  return embedding;
}

// Splits texts into batches so a single request never exceeds the
// provider's payload limits.
async function embedBatch(texts) {
  const embeddings = [];

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);
    const batchEmbeddings = await embedTexts(batch);
    embeddings.push(...batchEmbeddings);
  }

  return embeddings;
}

module.exports = { embedOne, embedBatch };
