const { z } = require('zod');

const searchSchema = z.object({
  question: z.string().trim().min(1).max(1000),
});

module.exports = { searchSchema };
