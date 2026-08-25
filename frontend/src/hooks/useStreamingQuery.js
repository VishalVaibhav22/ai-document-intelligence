import { useCallback, useEffect, useRef, useState } from 'react';
import { streamQuery } from '../services/queryStream';

function useStreamingQuery() {
  const [answer, setAnswer] = useState('');
  const [sources, setSources] = useState([]);
  const [queryId, setQueryId] = useState(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState(null);
  const abortControllerRef = useRef(null);

  const ask = useCallback(async (question) => {
    // Stop the previous stream before starting a new question.
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setAnswer('');
    setSources([]);
    setQueryId(null);
    setError(null);
    setIsStreaming(true);

    try {
      await streamQuery(question, {
        signal: controller.signal,
        onEvent: (event, data) => {
          if (event === 'meta') {
            setQueryId(data.queryId);
          } else if (event === 'sources') {
            setSources(data.sources);
          } else if (event === 'token') {
            setAnswer((prev) => prev + data.text);
          } else if (event === 'error') {
            setError(data.message);
          }
        },
      });
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message || 'Something went wrong');
      }
    } finally {
      setIsStreaming(false);
    }
  }, []);

  const stop = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  // Abort any active stream if the component using this hook unmounts.
  useEffect(() => {
    return () => abortControllerRef.current?.abort();
  }, []);

  return { answer, sources, queryId, isStreaming, error, ask, stop };
}

export default useStreamingQuery;
