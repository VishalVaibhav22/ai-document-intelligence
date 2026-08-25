import SourceCard from './SourceCard';

function SourcePanel({ sources, activeCitation }) {
  return (
    <div className="p-6 h-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-medium text-ink">Sources</h3>
        {sources.length > 0 && (
          <span className="text-xs font-medium text-ink-light bg-surface border border-border px-2 py-1 rounded">
            {sources.length} FOUND
          </span>
        )}
      </div>

      {sources.length === 0 ? (
        <p className="text-sm text-ink-light">Sources will appear here once you ask a question.</p>
      ) : (
        <div className="space-y-3">
          {sources.map((source) => (
            <SourceCard key={source.chunkId} source={source} isActive={activeCitation === source.number} />
          ))}
        </div>
      )}
    </div>
  );
}

export default SourcePanel;
