// A processing failure that retrying will not fix (corrupt PDF, no text,
// etc.). The document has already been marked FAILED with a specific message
// by the time this is thrown, so callers should not overwrite it.
class PermanentError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PermanentError';
  }
}

module.exports = PermanentError;
