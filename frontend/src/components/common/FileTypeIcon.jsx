import { FileText } from 'lucide-react';

// Small colored icon chip so PDF and TXT files are easy to tell apart in lists.
function FileTypeIcon({ title, size = 'md' }) {
  const isPdf = title?.toLowerCase().endsWith('.pdf');
  const dimensions = size === 'sm' ? 'w-6 h-6' : 'w-8 h-8';
  const iconSize = size === 'sm' ? 14 : 16;

  return (
    <div
      className={`${dimensions} rounded flex items-center justify-center shrink-0 ${
        isPdf ? 'bg-error-subtle text-error' : 'bg-canvas text-ink-light'
      }`}
    >
      <FileText size={iconSize} />
    </div>
  );
}

export default FileTypeIcon;
