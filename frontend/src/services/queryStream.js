import { API_URL } from './api';

// Splits one "event: X\ndata: Y" block into its event name and parsed data.
function parseEventBlock(block, onEvent) {
  let eventName = 'message';
  let dataLine = '';

  for (const line of block.split('\n')) {
    if (line.startsWith('event:')) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLine = line.slice(5).trim();
    }
  }

  if (!dataLine) return;
  onEvent(eventName, JSON.parse(dataLine));
}

// Streams POST /api/query as Server-Sent Events using fetch, since the
// request needs a POST body and an Authorization header (EventSource
// supports neither).
async function streamQuery(question, { signal, onEvent }) {
  const token = localStorage.getItem('token');

  const response = await fetch(`${API_URL}/api/query`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ question }),
    signal,
  });

  if (!response.ok || !response.body) {
    const data = await response.json().catch(() => ({}));
    const message = typeof data.error === 'string' ? data.error : 'Failed to ask your question';
    throw new Error(message);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    // SSE events are separated by a blank line. A chunk can contain a
    // partial event, so only complete ones are parsed out of the buffer.
    let boundary = buffer.indexOf('\n\n');
    while (boundary !== -1) {
      const block = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      parseEventBlock(block, onEvent);
      boundary = buffer.indexOf('\n\n');
    }
  }
}

export { streamQuery };
