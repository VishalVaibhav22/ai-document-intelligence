import { useState } from 'react';
import { Upload } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import DocumentList from '../components/documents/DocumentList';
import UploadModal from '../components/documents/UploadModal';
import ErrorBanner from '../components/common/ErrorBanner';
import Button from '../components/common/Button';
import useDocuments from '../hooks/useDocuments';
import { useAuth } from '../context/AuthContext';

function Documents() {
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const { data, isLoading, isError } = useDocuments();
  const { organization } = useAuth();

  return (
    <AppLayout>
      <div className="p-6 md:p-8 max-w-[1200px] mx-auto">
        <div className="flex items-center gap-2 text-sm text-ink-light mb-6">
          <span>{organization?.name}</span>
          <span>/</span>
          <span className="text-ink">Documents</span>
        </div>

        <div className="flex items-end justify-between gap-4 mb-6 flex-wrap">
          <div>
            <h1 className="text-2xl font-semibold text-ink mb-1">Documents</h1>
            <p className="text-sm text-ink-light">Your organization's private knowledge base.</p>
          </div>
          <Button onClick={() => setIsUploadOpen(true)}>
            <Upload size={16} />
            Upload document
          </Button>
        </div>

        {isError && <ErrorBanner message="Could not load your documents." />}

        {isLoading ? (
          <div className="text-sm text-ink-light">Loading documents...</div>
        ) : (
          <DocumentList documents={data.documents} onUploadClick={() => setIsUploadOpen(true)} />
        )}
      </div>

      {isUploadOpen && <UploadModal onClose={() => setIsUploadOpen(false)} />}
    </AppLayout>
  );
}

export default Documents;
