const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const env = require('../config/env');

// One shared client for the whole process, reused everywhere instead of
// opening a new connection pool per request. The pool is kept small because
// on serverless every warm function instance holds its own pool; use a
// pooled connection string (e.g. Neon's "-pooler" host) in production.
const adapter = new PrismaPg({ connectionString: env.DATABASE_URL, max: 5 });
const prisma = new PrismaClient({ adapter });

module.exports = prisma;
