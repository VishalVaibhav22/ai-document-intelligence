const { waitUntil } = require('@vercel/functions');
const env = require('../config/env');
const PermanentError = require('../utils/PermanentError');
const { processDocument, failDocument, GENERIC_FAILURE_MESSAGE } = require('../services/documentProcessing.service');

// Inline mode: process the document in the same function invocation, after
// the upload response has already been sent. On Vercel, waitUntil keeps the
// function alive until the promise settles; on a plain Node server it is a
// no-op and the promise simply runs in the background.
function processInline(documentId, organizationId) {
  const work = processDocument(documentId, organizationId).catch(async (err) => {
    console.error(`Processing document ${documentId} failed:`, err.message);
    // Permanent failures already stored a specific message.
    if (!(err instanceof PermanentError)) {
      await failDocument(documentId, GENERIC_FAILURE_MESSAGE).catch(() => {});
    }
  });

  waitUntil(work);
}

// Queue mode (Docker / long-running servers): hand the job to BullMQ so a
// separate processor process picks it up, with retries and backoff.
// Required lazily so serverless deployments never load or connect to Redis.
async function enqueue(documentId, organizationId, { replaceExisting }) {
  const { documentQueue, enqueueDocumentProcessing } = require('./documentQueue');

  if (replaceExisting) {
    // The old job keeps the same jobId as the document, so it has to be
    // removed before a fresh one can be queued in its place.
    const existingJob = await documentQueue.getJob(documentId);
    if (existingJob) {
      await existingJob.remove().catch(() => {});
    }
  }

  await enqueueDocumentProcessing(documentId, organizationId);
}

async function dispatchDocumentProcessing(documentId, organizationId, { replaceExisting = false } = {}) {
  if (env.REDIS_URL) {
    await enqueue(documentId, organizationId, { replaceExisting });
  } else {
    processInline(documentId, organizationId);
  }
}

module.exports = { dispatchDocumentProcessing };
