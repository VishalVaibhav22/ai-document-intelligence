const documentService = require('../services/document.service');

async function upload(req, res) {
  const document = await documentService.uploadDocument(req.user.organizationId, req.user.id, req.file);
  res.status(202).json({ document });
}

async function list(req, res) {
  const documents = await documentService.listDocuments(req.user.organizationId);
  res.json({ documents });
}

async function getById(req, res) {
  const result = await documentService.getDocumentDetails(req.user.organizationId, req.params.id);
  res.json(result);
}

async function remove(req, res) {
  await documentService.deleteDocument(req.user.organizationId, req.params.id);
  res.status(204).send();
}

async function retry(req, res) {
  const document = await documentService.retryDocument(req.user.organizationId, req.params.id);
  res.json({ document });
}

module.exports = { upload, list, getById, remove, retry };
