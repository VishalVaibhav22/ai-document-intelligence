const crypto = require('crypto');
const path = require('path');
const prisma = require('../db/prisma');
const PermanentError = require('../utils/PermanentError');
const { extractPages } = require('./extraction.service');
const { chunkDocument } = require('./chunking.service');
const { embedBatch } = require('./embedding.service');

// Shown when a document fails for a reason that might succeed on retry.
const GENERIC_FAILURE_MESSAGE = 'This document could not be processed. Please try again later.';

async function failDocument(documentId, message) {
  return prisma.document.update({
    where: { id: documentId },
    data: { status: 'FAILED', processingError: message, processedAt: new Date() },
  });
}

// Extracts, chunks, embeds, and stores a document's chunks. Always re-reads
// the document from the database instead of trusting job data, so this is
// safe to run again for retries: existing chunks are deleted first.
// Throws PermanentError for failures a retry can't fix; any other error is
// treated as transient (e.g. an embedding API hiccup).
async function processDocument(documentId, organizationId) {
  const document = await prisma.document.findUnique({ where: { id: documentId } });

  if (!document) {
    console.log(`Document ${documentId} no longer exists, skipping`);
    return;
  }

  if (document.organizationId !== organizationId) {
    await failDocument(documentId, 'This document could not be processed.');
    throw new PermanentError('Document organizationId does not match the job');
  }

  await prisma.document.update({
    where: { id: documentId },
    data: { status: 'PROCESSING' },
  });

  // Remove chunks from any previous attempt so a retry never duplicates data.
  await prisma.documentChunk.deleteMany({ where: { documentId } });

  const extension = path.extname(document.storageKey);

  const file = await prisma.documentFile.findUnique({ where: { documentId } });
  if (!file) {
    const message = 'The uploaded file could not be found.';
    await failDocument(documentId, message);
    throw new PermanentError(message);
  }
  // Prisma returns Bytes as a Uint8Array; Buffer gives us toString('utf8').
  const buffer = Buffer.from(file.data);

  let pages;
  try {
    pages = await extractPages(buffer, extension);
  } catch (err) {
    const message = extension === '.pdf' ? 'This PDF could not be read. It may be corrupted.' : 'This file could not be read.';
    await failDocument(documentId, message);
    throw new PermanentError(message);
  }

  const chunks = chunkDocument(pages);

  if (chunks.length === 0) {
    const message =
      extension === '.pdf'
        ? 'This PDF contains no readable text. Scanned documents are not supported.'
        : 'This file contains no readable text.';
    await failDocument(documentId, message);
    throw new PermanentError(message);
  }

  // Embedding calls can fail transiently (they already retry internally), so
  // this error propagates as a non-permanent failure: the queue retries it,
  // or inline mode marks the document FAILED with a generic message.
  const embeddings = await embedBatch(chunks.map((chunk) => chunk.content));

  const chunkRows = chunks.map((chunk) => ({
    id: crypto.randomUUID(),
    documentId: document.id,
    organizationId: document.organizationId,
    chunkIndex: chunk.chunkIndex,
    content: chunk.content,
    pageNumber: chunk.pageNumber,
    tokenCount: chunk.tokenCount,
  }));

  await prisma.documentChunk.createMany({ data: chunkRows });

  // Prisma can't write vector columns directly, so embeddings are set with
  // raw SQL: one UPDATE for all chunks (unnest pairs each id with its vector)
  // instead of one round trip per chunk, which matters on serverless where
  // the database is reached over the network.
  const ids = chunkRows.map((row) => row.id);
  const vectorLiterals = embeddings.map((embedding) => JSON.stringify(embedding));
  await prisma.$executeRaw`
    UPDATE document_chunks AS c
    SET embedding = v.embedding::vector
    FROM unnest(${ids}::text[], ${vectorLiterals}::text[]) AS v(id, embedding)
    WHERE c.id = v.id
  `;

  await prisma.document.update({
    where: { id: documentId },
    data: {
      status: 'READY',
      pageCount: pages.length,
      chunkCount: chunks.length,
      processingError: null,
      processedAt: new Date(),
    },
  });
}

module.exports = { processDocument, failDocument, GENERIC_FAILURE_MESSAGE };
