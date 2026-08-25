import { AlertCircle } from 'lucide-react';

function ErrorBanner({ message }) {
  if (!message) return null;

  return (
    <div className="flex items-center gap-2 px-4 py-3 rounded bg-error-subtle text-error text-sm">
      <AlertCircle size={16} className="shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export default ErrorBanner;
