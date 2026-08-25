const { normalizeText } = require('../utils/textNormalize');

const MAX_CHUNK_TOKENS = 1000;
const OVERLAP_TOKENS = 80;
const MIN_CHUNK_TOKENS = 20;

// Rough token estimate, not an exact tokenizer.
function estimateTokens(text) {
  return Math.ceil(text.length / 4);
}

function splitIntoParagraphs(text) {
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function splitIntoSentences(text) {
  return text.split(/(?<=[.!?])\s+/).filter(Boolean);
}

function hardSplit(text, maxChars) {
  const parts = [];
  for (let i = 0; i < text.length; i += maxChars) {
    parts.push(text.slice(i, i + maxChars));
  }
  return parts;
}

// Breaks the page text into pieces that are each guaranteed to fit within
// MAX_CHUNK_TOKENS, splitting paragraphs into sentences (and sentences into
// hard character chunks) only when they're too big on their own.
function splitIntoPieces(text) {
  const maxChars = MAX_CHUNK_TOKENS * 4;
  const pieces = [];

  for (const paragraph of splitIntoParagraphs(text)) {
    if (estimateTokens(paragraph) <= MAX_CHUNK_TOKENS) {
      pieces.push(paragraph);
      continue;
    }

    for (const sentence of splitIntoSentences(paragraph)) {
      if (estimateTokens(sentence) <= MAX_CHUNK_TOKENS) {
        pieces.push(sentence);
      } else {
        pieces.push(...hardSplit(sentence, maxChars));
      }
    }
  }

  return pieces;
}

// Carries roughly the last OVERLAP_TOKENS worth of characters from the end
// of a closed chunk into the start of the next one, so context isn't lost
// at the boundary.
function takeOverlapTail(text) {
  const overlapChars = OVERLAP_TOKENS * 4;
  if (text.length <= overlapChars) {
    return text;
  }

  const tail = text.slice(-overlapChars);
  const firstSpace = tail.indexOf(' ');
  return firstSpace === -1 ? tail : tail.slice(firstSpace + 1);
}

// Accumulates pieces into chunks, closing a chunk once the next piece
// would push it past MAX_CHUNK_TOKENS.
function accumulatePieces(pieces) {
  const chunks = [];
  let current = '';

  for (const piece of pieces) {
    const candidate = current ? `${current}\n\n${piece}` : piece;

    if (current && estimateTokens(candidate) > MAX_CHUNK_TOKENS) {
      chunks.push(current);
      current = `${takeOverlapTail(current)}\n\n${piece}`;
    } else {
      current = candidate;
    }
  }

  if (current) {
    chunks.push(current);
  }

  return chunks.filter((chunk) => estimateTokens(chunk) >= MIN_CHUNK_TOKENS);
}

// Chunks are never allowed to span pages, so each page is chunked on its
// own and chunkIndex just keeps counting up across the whole document.
function chunkDocument(pages) {
  const chunks = [];
  let chunkIndex = 0;

  for (const page of pages) {
    const normalized = normalizeText(page.text);
    if (!normalized) {
      continue;
    }

    const pieces = splitIntoPieces(normalized);
    const pageChunks = accumulatePieces(pieces);

    for (const content of pageChunks) {
      chunks.push({
        chunkIndex: chunkIndex++,
        content,
        pageNumber: page.pageNumber,
        tokenCount: estimateTokens(content),
      });
    }
  }

  return chunks;
}

module.exports = { chunkDocument, estimateTokens };
