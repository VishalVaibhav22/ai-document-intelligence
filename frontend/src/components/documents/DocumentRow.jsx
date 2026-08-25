import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { MoreHorizontal, Trash2, RefreshCw } from 'lucide-react';
import FileTypeIcon from '../common/FileTypeIcon';
import StatusBadge from '../common/StatusBadge';
import { deleteDocument, retryDocument } from '../../services/documents';

function formatDate(value) {
  return new Date(value).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function DocumentRow({ doc }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Close the actions menu when clicking anywhere outside it.
  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    }
    window.document.addEventListener('mousedown', handleClickOutside);
    return () => window.document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const deleteMutation = useMutation({
    mutationFn: () => deleteDocument(doc.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['documents'] }),
  });

  const retryMutation = useMutation({
    mutationFn: () => retryDocument(doc.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['documents'] }),
  });

  return (
    <div
      onClick={() => navigate(`/documents/${doc.id}`)}
      className="px-4 py-3 border-b border-border hover:bg-canvas transition-colors cursor-pointer group"
    >
      <div className="flex items-center gap-3 sm:grid sm:grid-cols-[1fr_120px_160px_90px_60px] sm:gap-4">
        <div className="flex items-center gap-3 min-w-0 flex-1 sm:flex-none">
          <FileTypeIcon title={doc.title} size="sm" />
          <div className="min-w-0">
            <p className="text-sm text-ink font-medium truncate">{doc.title}</p>
            <p className="text-xs text-ink-light sm:hidden">{formatDate(doc.createdAt)}</p>
          </div>
        </div>

        <div>
          <StatusBadge status={doc.status} />
        </div>

        <div className="hidden sm:block text-sm text-ink-light truncate">{formatDate(doc.createdAt)}</div>
        <div className="hidden sm:block text-sm text-ink-light text-right">
          {doc.status === 'READY' ? doc.chunkCount : '--'}
        </div>

        <div className="flex justify-center relative shrink-0" ref={menuRef}>
          <button
            onClick={(event) => {
              event.stopPropagation();
              setIsMenuOpen((open) => !open);
            }}
            className="p-1.5 text-ink-light hover:text-primary hover:bg-surface rounded"
          >
            <MoreHorizontal size={18} />
          </button>
          {isMenuOpen && (
            <div className="absolute right-0 top-8 bg-surface border border-border rounded shadow-lg z-10 w-36 py-1">
              {doc.status === 'FAILED' && (
                <button
                  onClick={(event) => {
                    event.stopPropagation();
                    retryMutation.mutate();
                    setIsMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-ink hover:bg-canvas"
                >
                  <RefreshCw size={14} />
                  Retry
                </button>
              )}
              <button
                onClick={(event) => {
                  event.stopPropagation();
                  deleteMutation.mutate();
                  setIsMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-error hover:bg-error-subtle"
              >
                <Trash2 size={14} />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DocumentRow;
