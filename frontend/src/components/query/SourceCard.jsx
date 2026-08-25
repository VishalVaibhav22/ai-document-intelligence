import FileTypeIcon from '../common/FileTypeIcon';

function SourceCard({ source, isActive }) {
  return (
    <div
      id={`source-${source.number}`}
      className={`bg-surface rounded-lg border p-4 transition-colors ${isActive ? 'border-primary' : 'border-border'}`}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <FileTypeIcon title={source.title} size="sm" />
          <h4 className="text-sm font-semibold text-ink truncate">{source.title}</h4>
        </div>
        <span className="w-5 h-5 rounded-full bg-primary-subtle text-primary text-xs font-medium flex items-center justify-center shrink-0">
          {source.number}
        </span>
      </div>
      {source.pageNumber != null && (
        <p className="text-xs font-medium text-ink-light uppercase tracking-wide mb-1">Page {source.pageNumber}</p>
      )}
      <p className="text-xs text-ink-light bg-canvas p-2 rounded border border-border line-clamp-3">{source.snippet}</p>
    </div>
  );
}

export default SourceCard;
