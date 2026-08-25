require('dotenv/config');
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
