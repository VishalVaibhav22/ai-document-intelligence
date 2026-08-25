const crypto = require('crypto');
const path = require('path');
const { UnrecoverableError } = require('bullmq');
const prisma = require('../db/prisma');
const storage = require('./storage.service');
const { extractPages } = require('./extraction.service');
const { chunkDocument } = require('./chunking.service');
const { embedBatch } = require('./embedding.service');

async function failDocument(documentId, message) {
  return prisma.document.update({
    where: { id: documentId },
    data: { status: 'FAILED', processingError: message, processedAt: new Date() },
  });
}

// Extracts, chunks, embeds, and stores a document's chunks. Always re-reads
// the document from the database instead of trusting job data, so this is
// safe to run again for retries: existing chunks are deleted first.
async function processDocument(documentId, organizationId) {
  const document = await prisma.document.findUnique({ where: { id: documentId } });

  if (!document) {
    console.log(`Document ${documentId} no longer exists, skipping`);
    return;
  }

  if (document.organizationId !== organizationId) {
    await failDocument(documentId, 'This document could not be processed.');
    throw new UnrecoverableError('Document organizationId does not match the job');
  }

  await prisma.document.update({
    where: { id: documentId },
    data: { status: 'PROCESSING' },
  });

  // Remove chunks from any previous attempt so a retry never duplicates data.
  await prisma.documentChunk.deleteMany({ where: { documentId } });

  const extension = path.extname(document.storageKey);

  let buffer;
  try {
    buffer = storage.readFile(document.storageKey);
  } catch (err) {
    const message = 'The uploaded file could not be found.';
    await failDocument(documentId, message);
    throw new UnrecoverableError(message);
  }

  let pages;
  try {
    pages = await extractPages(buffer, extension);
  } catch (err) {
    const message = extension === '.pdf' ? 'This PDF could not be read. It may be corrupted.' : 'This file could not be read.';
    await failDocument(documentId, message);
    throw new UnrecoverableError(message);
  }

  const chunks = chunkDocument(pages);

  if (chunks.length === 0) {
    const message =
      extension === '.pdf'
        ? 'This PDF contains no readable text. Scanned documents are not supported.'
        : 'This file contains no readable text.';
    await failDocument(documentId, message);
    throw new UnrecoverableError(message);
  }

  // Embedding calls can fail transiently, so this error is allowed to
  // propagate and retry through the job queue instead of failing the
  // document immediately.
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

  // Prisma can't write vector columns directly, so the embedding is set
  // with a separate raw SQL update for each chunk.
  for (let i = 0; i < chunkRows.length; i++) {
    const vectorLiteral = JSON.stringify(embeddings[i]);
    await prisma.$executeRaw`
      UPDATE document_chunks
      SET embedding = ${vectorLiteral}::vector
      WHERE id = ${chunkRows[i].id}
    `;
  }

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

module.exports = { processDocument, failDocument };
