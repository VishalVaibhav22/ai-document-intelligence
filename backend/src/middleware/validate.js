// Validates req.body against a zod schema and replaces it with the parsed
// (and coerced/trimmed) value, so controllers can trust req.body's shape.
function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        error: 'ValidationError',
        details: result.error.flatten().fieldErrors,
      });
    }

    req.body = result.data;
    next();
  };
}

module.exports = { validateBody };
