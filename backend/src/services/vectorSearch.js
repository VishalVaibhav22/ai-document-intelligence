const prisma = require('../db/prisma');
const env = require('../config/env');

// Semantic search over chunk embeddings for one organization.
// pgvector's <=> is cosine distance: smaller means more similar, so we
// order ascending and only look at READY documents.
async function vectorSearch(organizationId, questionEmbedding) {
  const vectorLiteral = JSON.stringify(questionEmbedding);

  return prisma.$queryRaw`
    SELECT
      c.id AS "chunkId",
      c."documentId",
      c.content,
      c."pageNumber",
      d.title AS "documentTitle",
      c.embedding <=> ${vectorLiteral}::vector AS distance
    FROM document_chunks c
    JOIN documents d ON d.id = c."documentId"
    WHERE c."organizationId" = ${organizationId}
      AND d.status = 'READY'
      AND c.embedding IS NOT NULL
    ORDER BY distance ASC
    LIMIT ${env.VECTOR_TOP_K}
  `;
}

module.exports = { vectorSearch };
