require('dotenv/config');
const env = require('./src/config/env');

// The standalone worker only makes sense in queue mode. Without REDIS_URL
// the API processes uploads itself, so there is nothing for this to do.
if (!env.REDIS_URL) {
  console.error('processor.js needs REDIS_URL. Without it, the API server processes documents inline.');
  process.exit(1);
}

const prisma = require('./src/db/prisma');
const { getRedisConnection } = require('./src/config/redis');
const { createDocumentWorker } = require('./src/queue/documentWorker');

const worker = createDocumentWorker();

console.log('Document processor started');

async function shutdown(signal) {
  console.log(`Received ${signal}, shutting down processor...`);
  // Lets any job currently being worked on finish before closing.
  await worker.close();
  await getRedisConnection().quit();
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
