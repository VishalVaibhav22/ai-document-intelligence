require('dotenv/config');
const app = require('./src/app');
const env = require('./src/config/env');
const prisma = require('./src/db/prisma');
const { documentQueue } = require('./src/queue/documentQueue');
const { getRedisConnection } = require('./src/config/redis');

const server = app.listen(env.PORT, () => {
  console.log(`Server is running on port ${env.PORT}`);
});

async function shutdown(signal) {
  console.log(`Received ${signal}, shutting down API server...`);
  server.close(async () => {
    await documentQueue.close();
    await getRedisConnection().quit();
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
