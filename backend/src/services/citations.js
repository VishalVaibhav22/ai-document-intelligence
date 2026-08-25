// Builds the source list shown to the client, in the same order the
// context chunks were numbered in the prompt.
function buildSourceList(contextChunks) {
  return contextChunks.map((chunk, index) => ({
    number: index + 1,
    chunkId: chunk.chunkId,
    documentId: chunk.documentId,
    title: chunk.documentTitle,
    pageNumber: chunk.pageNumber,
    snippet: chunk.content.slice(0, 200),
  }));
}

// Finds [n] markers in the answer and keeps only the ones that point at a
// real source. Also handles combined markers like "[1, 2]", which models
// write even when asked for separate brackets per source.
// A stream can split "[1]" across token events, so this only ever runs on
// the accumulated answer, never on individual tokens.
function extractCitedSourceNumbers(answerText, sourceCount) {
  const matches = answerText.match(/\[\s*\d+(?:\s*,\s*\d+)*\s*\]/g) || [];
  const numbers = matches.flatMap((match) =>
    match
      .slice(1, -1)
      .split(',')
      .map((n) => Number(n.trim()))
  );
  const validNumbers = numbers.filter((n) => n >= 1 && n <= sourceCount);
  return [...new Set(validNumbers)].sort((a, b) => a - b);
}

module.exports = { buildSourceList, extractCitedSourceNumbers };
