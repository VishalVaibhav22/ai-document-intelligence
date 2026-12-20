require('dotenv/config');
const app = require('./src/app');
const env = require('./src/config/env');
const prisma = require('./src/db/prisma');

// Long-running server entry point (local dev, Docker). On Vercel the
// "backend" service uses src/app.js as its entrypoint (see vercel.json), so
// this file is not used there.
const server = app.listen(env.PORT, () => {
  const mode = env.REDIS_URL ? 'queued (BullMQ worker)' : 'inline';
  console.log(`Server is running on port ${env.PORT} — document processing: ${mode}`);
});

async function shutdown(signal) {
  console.log(`Received ${signal}, shutting down API server...`);
  server.close(async () => {
    if (env.REDIS_URL) {
      const { documentQueue } = require('./src/queue/documentQueue');
      const { getRedisConnection } = require('./src/config/redis');
      await documentQueue.close();
      await getRedisConnection().quit();
    }
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
