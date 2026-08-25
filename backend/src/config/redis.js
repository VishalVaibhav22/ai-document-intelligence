const IORedis = require('ioredis');
const env = require('./env');

let connection;

// One Redis connection per process, created the first time it's needed.
function getRedisConnection() {
  if (!connection) {
    // BullMQ requires this to be null so it can keep retrying internally.
    connection = new IORedis(env.REDIS_URL, { maxRetriesPerRequest: null });
  }
  return connection;
}

module.exports = { getRedisConnection };
