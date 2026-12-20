const { Worker, UnrecoverableError } = require('bullmq');
const { getRedisConnection } = require('../config/redis');
const { processDocument, failDocument, GENERIC_FAILURE_MESSAGE } = require('../services/documentProcessing.service');
const PermanentError = require('../utils/PermanentError');
const { QUEUE_NAME } = require('./documentQueue');

function createDocumentWorker() {
  const worker = new Worker(
    QUEUE_NAME,
    async (job) => {
      const { documentId, organizationId } = job.data;

      try {
        await processDocument(documentId, organizationId);
      } catch (err) {
        // Permanent failures already set a specific error message inside
        // processDocument; UnrecoverableError tells BullMQ not to retry.
        if (err instanceof PermanentError) {
          throw new UnrecoverableError(err.message);
        }

        // Transient failures only get marked FAILED once every retry
        // attempt has been used up.
        const isLastAttempt = job.attemptsMade + 1 >= (job.opts.attempts ?? 1);
        if (isLastAttempt) {
          await failDocument(documentId, GENERIC_FAILURE_MESSAGE);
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
