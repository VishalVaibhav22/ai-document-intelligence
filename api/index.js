// Vercel serverless entry point. Every /api/* request (and /health) is
// rewritten here by vercel.json; the Express app routes it as usual, with
// req.url still holding the original path.
module.exports = require('../backend/src/app');
