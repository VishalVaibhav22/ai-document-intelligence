import { useState } from 'react';
import { FileText } from 'lucide-react';
import DocumentRow from './DocumentRow';
import Button from '../common/Button';

const FILTERS = [
  { key: 'ALL', label: 'All' },
  { key: 'READY', label: 'Ready' },
  { key: 'PROCESSING', label: 'Processing' },
  { key: 'FAILED', label: 'Failed' },
];

function matchesFilter(doc, filter) {
  if (filter === 'ALL') return true;
  if (filter === 'PROCESSING') return doc.status === 'UPLOADED' || doc.status === 'PROCESSING';
  return doc.status === filter;
}

function DocumentList({ documents, onUploadClick }) {
  const [filter, setFilter] = useState('ALL');

  if (documents.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center py-24 bg-surface border border-border rounded">
        <FileText size={32} className="text-ink-light mb-4" />
        <p className="text-ink font-medium mb-1">Your document library is empty.</p>
        <p className="text-sm text-ink-light mb-6">Upload your first document to start asking questions.</p>
        <Button onClick={onUploadClick}>Upload document</Button>
      </div>
    );
  }

  const filteredDocuments = documents.filter((doc) => matchesFilter(doc, filter));

  return (
    <div className="bg-surface border border-border rounded flex-1 flex flex-col overflow-hidden">
      <div className="flex items-center gap-2 p-3 border-b border-border bg-canvas overflow-x-auto">
        {FILTERS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-3 py-1.5 rounded text-sm font-medium shrink-0 transition-colors ${
              filter === key ? 'text-primary bg-primary-subtle' : 'text-ink-light hover:bg-surface'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="hidden sm:grid grid-cols-[1fr_120px_160px_90px_60px] gap-4 px-4 py-2.5 bg-canvas border-b border-border text-xs font-semibold text-ink-light uppercase tracking-wide">
        <div>Name</div>
        <div>Status</div>
        <div>Uploaded</div>
        <div className="text-right">Chunks</div>
        <div className="text-center">Actions</div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {filteredDocuments.length === 0 ? (
          <p className="text-sm text-ink-light p-6 text-center">No documents match this filter.</p>
        ) : (
          filteredDocuments.map((doc) => <DocumentRow key={doc.id} doc={doc} />)
        )}
      </div>
    </div>
  );
}

export default DocumentList;
