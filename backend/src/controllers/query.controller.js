const { runQuery } = require('../services/query.service');
const { startSSE, sendEvent } = require('../utils/sse');

async function query(req, res) {
  // res.on('close'), not req.on('close'): the request stream closes as
  // soon as its body is fully read, long before the client disconnects.
  // The response only closes early if the connection actually drops.
  const abortController = new AbortController();
  res.on('close', () => abortController.abort());

  startSSE(res);

  try {
    const events = runQuery(req.user.organizationId, req.user.id, req.body.question, abortController.signal);

    for await (const { event, data } of events) {
      if (res.writableEnded) break;
      sendEvent(res, event, data);
    }
  } catch (err) {
    console.error(err);
    if (!res.writableEnded) {
      sendEvent(res, 'error', { message: 'Something went wrong' });
    }
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
}

module.exports = { query };
