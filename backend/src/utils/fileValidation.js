const path = require('path');
const AppError = require('./AppError');

// Vercel rejects function request bodies over 4.5 MB, so uploads are capped
// a little below that to leave room for the multipart envelope.
const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024;

const ALLOWED_TYPES = {
  '.pdf': 'application/pdf',
  '.txt': 'text/plain',
};

const PDF_SIGNATURE = '%PDF-';

// Checks size, extension, MIME type, and a basic magic-byte signature so a
// renamed binary can't slip through as a PDF or TXT file. Returns the
// validated extension on success.
function validateUploadedFile(file) {
  if (!file) {
    throw new AppError(400, 'No file uploaded');
  }

  if (file.size === 0) {
    throw new AppError(400, 'Uploaded file is empty');
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new AppError(400, 'File exceeds the 4 MB size limit');
  }

  const extension = path.extname(file.originalname).toLowerCase();
  const expectedMimeType = ALLOWED_TYPES[extension];

  if (!expectedMimeType) {
    throw new AppError(400, 'Unsupported file type. Only PDF and TXT files are allowed');
  }

  if (file.mimetype !== expectedMimeType) {
    throw new AppError(400, 'File extension does not match its content type');
  }

  if (extension === '.pdf') {
    const signature = file.buffer.subarray(0, 5).toString('ascii');
    if (signature !== PDF_SIGNATURE) {
      throw new AppError(400, 'File is not a valid PDF');
    }
  }

  if (extension === '.txt') {
    const sample = file.buffer.subarray(0, 1024);
    if (sample.includes(0)) {
      throw new AppError(400, 'File does not look like a valid text file');
    }
  }

  return extension;
}

module.exports = { validateUploadedFile, MAX_FILE_SIZE_BYTES };
