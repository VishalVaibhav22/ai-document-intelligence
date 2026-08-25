import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, RefreshCw, MessageSquare, FileText } from 'lucide-react';
import { getDocument, retryDocument } from '../services/documents';
import StatusBadge from '../components/common/StatusBadge';
import ErrorBanner from '../components/common/ErrorBanner';
import Button from '../components/common/Button';

function formatDate(value) {
  return new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatSize(bytes) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// This screen intentionally skips the sidebar to stay focused on one document.
function DocumentDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['documents', id],
    queryFn: () => getDocument(id),
  });

  const retryMutation = useMutation({
    mutationFn: () => retryDocument(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['documents', id] }),
  });

  if (isLoading) {
    return <div className="p-8 text-sm text-ink-light">Loading document...</div>;
  }

  if (isError || !data) {
    return (
      <div className="p-8 max-w-lg">
        <ErrorBanner message="Could not load this document." />
      </div>
    );
  }

  const { document: doc, chunkPreview } = data;

  return (
    <div className="h-screen flex flex-col bg-canvas">
      <header className="h-16 px-4 md:px-6 flex items-center justify-between border-b border-border bg-surface shrink-0">
        <div className="flex items-center gap-4 min-w-0">
          <button onClick={() => navigate('/documents')} className="p-2 -ml-2 rounded-full hover:bg-canvas text-ink-light shrink-0">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-lg font-semibold text-ink truncate">{doc.title}</h1>
          <StatusBadge status={doc.status} />
        </div>
        <div className="flex gap-2 shrink-0">
          {doc.status === 'FAILED' && (
            <Button variant="secondary" onClick={() => retryMutation.mutate()} disabled={retryMutation.isPending}>
              <RefreshCw size={16} />
              <span className="hidden sm:inline">{retryMutation.isPending ? 'Retrying...' : 'Retry'}</span>
            </Button>
          )}
          <Button onClick={() => navigate('/ask')}>
            <MessageSquare size={16} />
            <span className="hidden sm:inline">Ask a question</span>
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 md:p-6">
        <div className="max-w-3xl mx-auto space-y-6">
          {doc.status === 'FAILED' && doc.processingError && <ErrorBanner message={doc.processingError} />}

          <section className="bg-surface border border-border rounded-lg p-4 flex flex-wrap gap-x-8 gap-y-4">
            <div>
              <p className="text-xs font-semibold text-ink-light uppercase mb-1">Type</p>
              <p className="text-sm font-medium text-ink">{doc.mimeType === 'application/pdf' ? 'PDF' : 'TXT'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-ink-light uppercase mb-1">Size</p>
              <p className="text-sm font-medium text-ink">{formatSize(doc.sizeBytes)}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-ink-light uppercase mb-1">Pages</p>
              <p className="text-sm font-medium text-ink">{doc.pageCount ?? '--'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-ink-light uppercase mb-1">Chunks</p>
              <p className="text-sm font-medium text-primary">{doc.chunkCount}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-ink-light uppercase mb-1">Uploaded</p>
              <p className="text-sm font-medium text-ink">{formatDate(doc.createdAt)}</p>
            </div>
          </section>

          <section>
            <h2 className="text-base font-medium text-ink mb-3 pb-2 border-b border-border">Chunks</h2>

            {chunkPreview.length === 0 ? (
              <p className="text-sm text-ink-light">
                {doc.status === 'READY'
                  ? 'No chunks were stored for this document.'
                  : 'Chunks will appear once processing finishes.'}
              </p>
            ) : (
              <div className="bg-surface border border-border rounded-lg overflow-hidden">
                <div className="hidden sm:grid grid-cols-[90px_90px_1fr] gap-4 px-4 py-2.5 bg-canvas border-b border-border text-xs font-semibold text-ink-light uppercase">
                  <div>Chunk</div>
                  <div>Source</div>
                  <div>Content preview</div>
                </div>
                {chunkPreview.map((chunk) => (
                  <div
                    key={chunk.id}
                    className="grid grid-cols-1 sm:grid-cols-[90px_90px_1fr] gap-1 sm:gap-4 px-4 py-3 border-b border-border last:border-b-0"
                  >
                    <div className="text-xs sm:text-sm text-ink-light font-medium sm:font-normal">
                      Chunk {String(chunk.chunkIndex + 1).padStart(2, '0')}
                    </div>
                    <div className="text-xs sm:text-sm text-ink-light flex items-center gap-1">
                      <FileText size={13} />
                      {chunk.pageNumber != null ? `Page ${chunk.pageNumber}` : '--'}
                    </div>
                    <div className="text-sm text-ink line-clamp-2">{chunk.content}</div>
                  </div>
                ))}
              </div>
            )}

            {doc.chunkCount > chunkPreview.length && (
              <p className="text-xs text-ink-light mt-2">
                Showing {chunkPreview.length} of {doc.chunkCount} chunks.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default DocumentDetails;
