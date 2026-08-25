import { useQuery } from '@tanstack/react-query';
import { listDocuments } from '../services/documents';

const ACTIVE_STATUSES = ['UPLOADED', 'PROCESSING'];

function useDocuments() {
  return useQuery({
    queryKey: ['documents'],
    queryFn: listDocuments,
    // Poll while a document is still processing, stop once everything
    // has reached a final state.
    refetchInterval: (query) => {
      const documents = query.state.data?.documents ?? [];
      const isProcessing = documents.some((doc) => ACTIVE_STATUSES.includes(doc.status));
      return isProcessing ? 3000 : false;
    },
  });
}

export default useDocuments;
