const multer = require('multer');
const AppError = require('../utils/AppError');

// Must be registered last. Express recognizes it as an error handler
// because it takes 4 arguments.
function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File exceeds the 4 MB size limit' });
    }
    return res.status(400).json({ error: 'File upload failed' });
  }

  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
}

module.exports = errorHandler;
