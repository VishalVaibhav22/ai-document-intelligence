const crypto = require('crypto');
const prisma = require('../db/prisma');
const AppError = require('../utils/AppError');
const { validateUploadedFile } = require('../utils/fileValidation');
const { dispatchDocumentProcessing } = require('../queue/dispatch');

async function uploadDocument(organizationId, userId, file) {
  const extension = validateUploadedFile(file);

  const documentId = crypto.randomUUID();
  // The key only records where the file belongs and its extension; the bytes
  // themselves are stored in document_files alongside the document row.
  const storageKey = `${organizationId}/${documentId}${extension}`;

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
      file: { create: { data: file.buffer } },
    },
  });

  await dispatchDocumentProcessing(documentId, organizationId);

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

  // Chunks and the stored file are removed by the database cascade on
  // Document deletion. If a job for this document is still queued, the
  // worker checks whether the document still exists and simply skips it.
  await prisma.document.delete({ where: { id: documentId } });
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

  await dispatchDocumentProcessing(documentId, organizationId, { replaceExisting: true });

  return updated;
}

module.exports = { uploadDocument, listDocuments, getDocumentDetails, deleteDocument, retryDocument };
