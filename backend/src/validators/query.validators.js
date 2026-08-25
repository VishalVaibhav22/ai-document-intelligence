const { z } = require('zod');

const querySchema = z.object({
  question: z.string().trim().min(1).max(1000),
});

module.exports = { querySchema };
