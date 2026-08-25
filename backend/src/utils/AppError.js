// An expected, user-facing error (bad request, not found, unauthorized...).
// Anything else that gets thrown is treated as a bug and hidden from the client.
class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

module.exports = AppError;
