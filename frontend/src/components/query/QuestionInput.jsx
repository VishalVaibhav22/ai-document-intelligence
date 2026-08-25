import { useState } from 'react';
import { Search } from 'lucide-react';
import Button from '../common/Button';

function QuestionInput({ onAsk, isStreaming }) {
  const [question, setQuestion] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || isStreaming) return;
    onAsk(trimmed);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="relative bg-surface rounded-lg border border-border focus-within:border-primary transition-colors mb-8"
    >
      <textarea
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            handleSubmit(event);
          }
        }}
        placeholder="Ask a question about your documents..."
        rows={3}
        className="w-full bg-transparent border-none rounded-lg p-4 pb-14 text-base text-ink placeholder:text-ink-light resize-none focus:outline-none"
      />
      <div className="absolute bottom-3 right-3">
        <Button type="submit" disabled={!question.trim() || isStreaming}>
          <Search size={16} />
          Ask
        </Button>
      </div>
    </form>
  );
}

export default QuestionInput;
