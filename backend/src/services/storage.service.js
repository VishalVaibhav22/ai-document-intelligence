const fs = require('fs');
const path = require('path');

const UPLOAD_ROOT = path.join(__dirname, '..', '..', 'uploads');

// Small local-disk storage interface. If this project later moves to
// S3/R2, only this file needs to change.
function saveFile(organizationId, documentId, extension, buffer) {
  const storageKey = `${organizationId}/${documentId}${extension}`;
  const fullPath = path.join(UPLOAD_ROOT, storageKey);

  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, buffer);

  return storageKey;
}

function readFile(storageKey) {
  return fs.readFileSync(path.join(UPLOAD_ROOT, storageKey));
}

function deleteFile(storageKey) {
  const fullPath = path.join(UPLOAD_ROOT, storageKey);
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
}

module.exports = { saveFile, readFile, deleteFile };
