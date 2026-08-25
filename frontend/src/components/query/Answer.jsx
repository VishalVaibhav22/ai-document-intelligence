// Splits the answer into plain text and citation marker segments, e.g.
// "Leave is 24 days [1, 2]." becomes text + a citation segment for [1, 2].
function splitIntoSegments(text) {
  const pattern = /\[\s*\d+(?:\s*,\s*\d+)*\s*\]/g;
  const segments = [];
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    const numbers = match[0]
      .slice(1, -1)
      .split(',')
      .map((n) => Number(n.trim()));
    segments.push({ type: 'citation', numbers });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    segments.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return segments;
}

function Answer({ text, sources, isStreaming, onCitationClick }) {
  const segments = splitIntoSegments(text);

  return (
    <div className="bg-surface rounded-lg border border-border p-6">
      <p className="text-base text-ink leading-relaxed whitespace-pre-wrap">
        {segments.map((segment, index) =>
          segment.type === 'text' ? (
            <span key={index}>{segment.value}</span>
          ) : (
            segment.numbers.map((number) => {
              const source = sources.find((s) => s.number === number);
              if (!source) return null;
              return (
                <button
                  key={`${index}-${number}`}
                  onClick={() => onCitationClick(number)}
                  className="inline-flex items-center justify-center w-5 h-5 mx-0.5 rounded-full bg-primary-subtle text-primary text-xs font-medium hover:bg-primary hover:text-white transition-colors align-middle"
                >
                  {number}
                </button>
              );
            })
          )
        )}
        {isStreaming && <span className="inline-block w-0.5 h-4 ml-0.5 bg-ink align-middle animate-pulse" />}
      </p>
    </div>
  );
}

export default Answer;
