// Cleans up raw extracted text before it gets chunked.
function normalizeText(text) {
  const controlChars = new RegExp('[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F]', 'g');

  return text
    .replace(/\r\n?/g, '\n')
    .replace(controlChars, '')
    .replace(/(\w)-\n(\w)/g, '$1$2') // rejoin words split across a line break
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

module.exports = { normalizeText };
