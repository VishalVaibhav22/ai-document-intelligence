const { embedOne } = require('./embedding.service');
const { vectorSearch } = require('./vectorSearch');
const { keywordSearch } = require('./keywordSearch');
const env = require('../config/env');

// Adds weighted reciprocal-rank scores from one result list into the
// shared scores map, keyed by chunk id so both methods can agree on a chunk.
// Also keeps each method's raw score (distance / textRank) so callers can
// still inspect them, e.g. for a relevance check.
function addRankedResults(results, weight, method, scores) {
  results.forEach((result, index) => {
    const rank = index + 1;
    const rrfScore = weight / (env.RRF_K + rank);

    if (!scores.has(result.chunkId)) {
      scores.set(result.chunkId, {
        chunkId: result.chunkId,
        documentId: result.documentId,
        documentTitle: result.documentTitle,
        pageNumber: result.pageNumber,
        content: result.content,
        score: 0,
        methods: [],
      });
    }

    const entry = scores.get(result.chunkId);
    entry.score += rrfScore;
    entry.methods.push(method);

    if (result.distance !== undefined) entry.distance = result.distance;
    if (result.rank !== undefined) entry.textRank = result.rank;
  });
}

// Combines vector and keyword results by rank position, not by raw score,
// since cosine distance and ts_rank_cd are on different scales and can't
// be compared directly.
function reciprocalRankFusion(vectorResults, keywordResults) {
  const scores = new Map();

  addRankedResults(vectorResults, env.SEMANTIC_WEIGHT, 'vector', scores);
  addRankedResults(keywordResults, env.KEYWORD_WEIGHT, 'keyword', scores);

  return [...scores.values()].sort((a, b) => b.score - a.score);
}

async function hybridSearch(organizationId, question, topK = env.CONTEXT_TOP_K) {
  const questionEmbedding = await embedOne(question);

  const [vectorResults, keywordResults] = await Promise.all([
    vectorSearch(organizationId, questionEmbedding),
    keywordSearch(organizationId, question),
  ]);

  const merged = reciprocalRankFusion(vectorResults, keywordResults);
  return merged.slice(0, topK);
}

// Cosine distance is the only score in the system that's a real bounded
// similarity value, so relevance is judged from the best vector match
// among the results, converted with similarity = 1 - distance.
function getTopSimilarity(results) {
  const distances = results.map((r) => r.distance).filter((d) => d !== undefined);
  if (distances.length === 0) return 0;
  return 1 - Math.min(...distances);
}

module.exports = { hybridSearch, getTopSimilarity };
