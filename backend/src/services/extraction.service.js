// Reads text out of an uploaded file, page by page for PDFs.
// Returns [{ pageNumber, text }]; pageNumber is null for TXT files.

async function extractPdfPages(buffer) {
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');

  const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buffer), verbosity: 0 }).promise;
  const pages = [];

  for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
    const page = await doc.getPage(pageNumber);
    const content = await page.getTextContent();

    let text = '';
    for (const item of content.items) {
      text += item.str;
      text += item.hasEOL ? '\n' : ' ';
    }

    pages.push({ pageNumber, text });
  }

  return pages;
}

function extractTxtPages(buffer) {
  return [{ pageNumber: null, text: buffer.toString('utf8') }];
}

async function extractPages(buffer, extension) {
  if (extension === '.pdf') {
    return extractPdfPages(buffer);
  }
  return extractTxtPages(buffer);
}

module.exports = { extractPages };
