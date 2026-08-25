import { CheckCircle2, Clock3, AlertCircle, RefreshCw } from 'lucide-react';

const STATUS = {
  UPLOADED: { label: 'Uploaded', icon: Clock3, className: 'bg-canvas text-ink-light' },
  PROCESSING: { label: 'Processing', icon: RefreshCw, className: 'bg-warning-subtle text-warning', spin: true },
  READY: { label: 'Ready', icon: CheckCircle2, className: 'bg-success-subtle text-success' },
  FAILED: { label: 'Failed', icon: AlertCircle, className: 'bg-error-subtle text-error' },
};

function StatusBadge({ status }) {
  const config = STATUS[status] ?? STATUS.UPLOADED;
  const Icon = config.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium ${config.className}`}>
      <Icon size={12} className={config.spin ? 'animate-spin' : ''} />
      {config.label}
    </span>
  );
}

export default StatusBadge;
