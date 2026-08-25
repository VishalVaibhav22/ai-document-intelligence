const crypto = require('crypto');
const prisma = require('../db/prisma');
const AppError = require('../utils/AppError');
const storage = require('./storage.service');
const { validateUploadedFile } = require('../utils/fileValidation');
const { documentQueue, enqueueDocumentProcessing } = require('../queue/documentQueue');

async function uploadDocument(organizationId, userId, file) {
  const extension = validateUploadedFile(file);

  const documentId = crypto.randomUUID();
  const storageKey = storage.saveFile(organizationId, documentId, extension, file.buffer);

  const document = await prisma.document.create({
    data: {
      id: documentId,
      organizationId,
      uploadedById: userId,
      title: file.originalname,
      storageKey,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      status: 'UPLOADED',
    },
  });

  await enqueueDocumentProcessing(documentId, organizationId);

  return document;
}

async function listDocuments(organizationId) {
  return prisma.document.findMany({
    where: { organizationId },
    orderBy: { createdAt: 'desc' },
  });
}

async function getDocumentDetails(organizationId, documentId) {
  const document = await prisma.document.findFirst({
    where: { id: documentId, organizationId },
  });

  if (!document) {
    throw new AppError(404, 'Document not found');
  }

  const chunks = await prisma.documentChunk.findMany({
    where: { documentId },
    orderBy: { chunkIndex: 'asc' },
    take: 3,
    select: { id: true, chunkIndex: true, pageNumber: true, tokenCount: true, content: true },
  });

  const chunkPreview = chunks.map((chunk) => ({
    ...chunk,
    content: chunk.content.slice(0, 200),
  }));

  return { document, chunkPreview };
}

async function deleteDocument(organizationId, documentId) {
  const document = await prisma.document.findFirst({
    where: { id: documentId, organizationId },
  });

  if (!document) {
    throw new AppError(404, 'Document not found');
  }

  // Chunks are removed by the database cascade on Document deletion. If a
  // job for this document is still queued, the worker checks whether the
  // document still exists and simply skips it.
  await prisma.document.delete({ where: { id: documentId } });
  storage.deleteFile(document.storageKey);
}

async function retryDocument(organizationId, documentId) {
  const document = await prisma.document.findFirst({
    where: { id: documentId, organizationId },
  });

  if (!document) {
    throw new AppError(404, 'Document not found');
  }

  if (document.status !== 'FAILED') {
    throw new AppError(400, 'Only failed documents can be retried');
  }

  const updated = await prisma.document.update({
    where: { id: documentId },
    data: { status: 'UPLOADED', processingError: null },
  });

  // The old job (completed or failed) keeps the same jobId as the document,
  // so it has to be removed before a fresh one can be queued in its place.
  const existingJob = await documentQueue.getJob(documentId);
  if (existingJob) {
    await existingJob.remove().catch(() => {});
  }
  await enqueueDocumentProcessing(documentId, organizationId);

  return updated;
}

module.exports = { uploadDocument, listDocuments, getDocumentDetails, deleteDocument, retryDocument };
