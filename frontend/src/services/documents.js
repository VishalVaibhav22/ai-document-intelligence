import { apiFetch } from './api';

function listDocuments() {
  return apiFetch('/api/documents');
}

function getDocument(id) {
  return apiFetch(`/api/documents/${id}`);
}

function uploadDocument(file) {
  const formData = new FormData();
  formData.append('file', file);
  // Let the browser set the multipart Content-Type (with boundary) itself.
  return apiFetch('/api/documents', { method: 'POST', body: formData });
}

function deleteDocument(id) {
  return apiFetch(`/api/documents/${id}`, { method: 'DELETE' });
}

function retryDocument(id) {
  return apiFetch(`/api/documents/${id}/retry`, { method: 'POST' });
}

export { listDocuments, getDocument, uploadDocument, deleteDocument, retryDocument };
