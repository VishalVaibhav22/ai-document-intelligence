import { useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Upload, X, FileText } from 'lucide-react';
import { uploadDocument } from '../../services/documents';
import Button from '../common/Button';
import ErrorBanner from '../common/ErrorBanner';

// Matches the backend limit, which sits under Vercel's 4.5 MB request cap.
const MAX_SIZE_BYTES = 4 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['.pdf', '.txt'];

function isAllowedFile(file) {
  return ALLOWED_EXTENSIONS.some((ext) => file.name.toLowerCase().endsWith(ext));
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function UploadModal({ onClose }) {
  const [file, setFile] = useState(null);
  const [validationError, setValidationError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef(null);
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: () => uploadDocument(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      onClose();
    },
  });

  function pickFile(selected) {
    if (!selected) return;
    if (!isAllowedFile(selected)) {
      setValidationError('Only PDF and TXT files are supported.');
      return;
    }
    if (selected.size > MAX_SIZE_BYTES) {
      setValidationError('File exceeds the 4 MB size limit.');
      return;
    }
    setValidationError('');
    setFile(selected);
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    pickFile(event.dataTransfer.files[0]);
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-surface rounded-lg shadow-lg w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-ink">Upload document</h2>
          <button onClick={onClose} className="text-ink-light hover:text-ink">
            <X size={20} />
          </button>
        </div>

        {!file ? (
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              isDragging ? 'border-primary bg-primary-subtle' : 'border-border'
            }`}
          >
            <Upload size={28} className="mx-auto mb-3 text-ink-light" />
            <p className="text-sm text-ink mb-1">Drop a PDF or TXT file here</p>
            <p className="text-xs text-ink-light mb-4">Maximum size: 4 MB</p>
            <Button variant="secondary" onClick={() => inputRef.current?.click()}>
              Choose file
            </Button>
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.txt"
              className="hidden"
              onChange={(event) => pickFile(event.target.files[0])}
            />
          </div>
        ) : (
          <div className="border border-border rounded-lg p-4 flex items-center gap-3">
            <FileText size={20} className="text-ink-light shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-ink truncate">{file.name}</p>
              <p className="text-xs text-ink-light">{formatFileSize(file.size)}</p>
            </div>
            <button onClick={() => setFile(null)} className="text-ink-light hover:text-error">
              <X size={18} />
            </button>
          </div>
        )}

        {(validationError || uploadMutation.isError) && (
          <div className="mt-4">
            <ErrorBanner message={validationError || uploadMutation.error.message} />
          </div>
        )}

        <div className="flex justify-end gap-2 mt-6">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!file || uploadMutation.isPending} onClick={() => uploadMutation.mutate()}>
            {uploadMutation.isPending ? 'Uploading...' : 'Upload'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default UploadModal;
