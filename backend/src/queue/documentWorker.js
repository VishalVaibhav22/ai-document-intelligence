const { Worker, UnrecoverableError } = require('bullmq');
const { getRedisConnection } = require('../config/redis');
const { processDocument, failDocument } = require('../services/documentProcessing.service');
const { QUEUE_NAME } = require('./documentQueue');

function createDocumentWorker() {
  const worker = new Worker(
    QUEUE_NAME,
    async (job) => {
      const { documentId, organizationId } = job.data;

      try {
        await processDocument(documentId, organizationId);
      } catch (err) {
        const isLastAttempt = job.attemptsMade + 1 >= (job.opts.attempts ?? 1);
        const isUnrecoverable = err instanceof UnrecoverableError;

        // Permanent failures already set a specific error message inside
        // processDocument. Transient ones only get marked FAILED once
        // every retry attempt has been used up.
        if (!isUnrecoverable && isLastAttempt) {
          await failDocument(documentId, 'This document could not be processed. Please try again later.');
        }

        throw err;
      }
    },
    {
      connection: getRedisConnection(),
      concurrency: 2,
      // Document processing (extraction + several embedding calls) can
      // take longer than BullMQ's default lock, so give it more room
      // before a job is considered stalled.
      lockDuration: 60000,
    }
  );

  worker.on('failed', (job, err) => {
    console.error(`Document processing job ${job?.id} failed:`, err.message);
  });

  return worker;
}

module.exports = { createDocumentWorker };
