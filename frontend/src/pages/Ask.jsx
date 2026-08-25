import { useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import QuestionInput from '../components/query/QuestionInput';
import Answer from '../components/query/Answer';
import SourcePanel from '../components/query/SourcePanel';
import ErrorBanner from '../components/common/ErrorBanner';
import Button from '../components/common/Button';
import useStreamingQuery from '../hooks/useStreamingQuery';
import useDocuments from '../hooks/useDocuments';

function Ask() {
  const [activeCitation, setActiveCitation] = useState(null);
  const { answer, sources, isStreaming, error, ask } = useStreamingQuery();
  const { data } = useDocuments();

  const hasReadyDocuments = (data?.documents ?? []).some((doc) => doc.status === 'READY');

  function handleCitationClick(number) {
    setActiveCitation(number);
    window.document.getElementById(`source-${number}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  return (
    <AppLayout>
      <div className="h-full flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
        <div className="flex-1 overflow-y-auto lg:border-r border-border">
          <div className="p-6 md:p-8 max-w-[760px] mx-auto">
            <div className="mb-8">
              <h1 className="text-2xl font-semibold text-ink mb-2">Ask your documents</h1>
              <p className="text-base text-ink-light">Search across your organization's uploaded documents.</p>
            </div>

            {!hasReadyDocuments ? (
              <div className="bg-surface border border-border rounded-lg p-8 text-center">
                <p className="text-ink font-medium mb-1">Upload and process a document first.</p>
                <p className="text-sm text-ink-light mb-4">
                  You need at least one ready document before you can ask a question.
                </p>
                <Link to="/documents">
                  <Button>Go to Documents</Button>
                </Link>
              </div>
            ) : (
              <>
                <QuestionInput onAsk={ask} isStreaming={isStreaming} />

                {error && (
                  <div className="mb-6">
                    <ErrorBanner message={error} />
                  </div>
                )}

                {(answer || isStreaming) && (
                  <div>
                    <h2 className="text-base font-medium text-ink mb-3">Answer</h2>
                    <Answer text={answer} sources={sources} isStreaming={isStreaming} onCitationClick={handleCitationClick} />
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {hasReadyDocuments && (
          <div className="w-full lg:w-[360px] shrink-0 bg-canvas border-t lg:border-t-0 border-border overflow-y-auto">
            <SourcePanel sources={sources} activeCitation={activeCitation} />
          </div>
        )}
      </div>
    </AppLayout>
  );
}

export default Ask;
