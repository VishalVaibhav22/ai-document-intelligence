const prisma = require('../db/prisma');
const env = require('../config/env');

// Full-text search over chunk content for one organization. If the
// question is only stop words, websearch_to_tsquery returns an empty
// query and the match simply returns no rows - not an error.
async function keywordSearch(organizationId, question) {
  return prisma.$queryRaw`
    SELECT
      c.id AS "chunkId",
      c."documentId",
      c.content,
      c."pageNumber",
      d.title AS "documentTitle",
      ts_rank_cd(c.tsv, websearch_to_tsquery('english', ${question})) AS rank
    FROM document_chunks c
    JOIN documents d ON d.id = c."documentId"
    WHERE c."organizationId" = ${organizationId}
      AND d.status = 'READY'
      AND c.tsv @@ websearch_to_tsquery('english', ${question})
    ORDER BY rank DESC
    LIMIT ${env.KEYWORD_TOP_K}
  `;
}

module.exports = { keywordSearch };
