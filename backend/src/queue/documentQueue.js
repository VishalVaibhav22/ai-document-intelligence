const { Queue } = require('bullmq');
const { getRedisConnection } = require('../config/redis');

const QUEUE_NAME = 'document-processing';

const documentQueue = new Queue(QUEUE_NAME, { connection: getRedisConnection() });

// jobId is the document's own id, so a document can never end up queued
// twice by accident.
async function enqueueDocumentProcessing(documentId, organizationId) {
  await documentQueue.add(
    'process-document',
    { documentId, organizationId },
    {
      jobId: documentId,
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
      removeOnComplete: { count: 100 },
    }
  );
}

module.exports = { documentQueue, enqueueDocumentProcessing, QUEUE_NAME };
