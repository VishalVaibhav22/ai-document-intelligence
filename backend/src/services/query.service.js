const prisma = require('../db/prisma');
const env = require('../config/env');
const { hybridSearch, getTopSimilarity } = require('./hybrid');
const { selectContextChunks, buildPrompt, REFUSAL_MESSAGE } = require('./promptBuilder');
const { buildSourceList, extractCitedSourceNumbers } = require('./citations');
const { streamAnswer } = require('./llm.service');

// Runs the full question-answering flow and yields SSE events as they
// become ready. The controller just writes each yielded event to the
// response; all retrieval/LLM/citation logic lives here.
async function* runQuery(organizationId, userId, question, abortSignal) {
  const results = await hybridSearch(organizationId, question);
  const contextChunks = selectContextChunks(results, env.CONTEXT_TOKEN_BUDGET);
  const topSimilarity = getTopSimilarity(contextChunks);

  if (contextChunks.length === 0 || topSimilarity < env.MIN_SIMILARITY) {
    const query = await prisma.query.create({
      data: {
        organizationId,
        userId,
        question,
        answer: REFUSAL_MESSAGE,
        sourceChunkIds: [],
        status: 'COMPLETED',
      },
    });

    yield { event: 'meta', data: { queryId: query.id, degraded: true } };
    yield { event: 'sources', data: { sources: [] } };
    yield { event: 'token', data: { text: REFUSAL_MESSAGE } };
    yield { event: 'done', data: { queryId: query.id, usage: null } };
    return;
  }

  const sources = buildSourceList(contextChunks);
  const { systemInstruction, prompt } = buildPrompt(question, contextChunks);

  const query = await prisma.query.create({
    data: { organizationId, userId, question, status: 'STREAMING' },
  });

  yield { event: 'meta', data: { queryId: query.id, degraded: false } };
  yield { event: 'sources', data: { sources } };

  let answer = '';
  let usage = null;

  try {
    const stream = await streamAnswer(systemInstruction, prompt, abortSignal);

    for await (const chunk of stream) {
      if (chunk.text) {
        answer += chunk.text;
        yield { event: 'token', data: { text: chunk.text } };
      }
      if (chunk.usageMetadata) {
        usage = chunk.usageMetadata;
      }
    }
  } catch (err) {
    if (err.name === 'AbortError') {
      // The client disconnected. There's no one left to send events to.
      await prisma.query.update({
        where: { id: query.id },
        data: { status: 'FAILED', answer: answer || null },
      });
      return;
    }

    await prisma.query.update({ where: { id: query.id }, data: { status: 'FAILED' } });
    yield { event: 'error', data: { message: 'Something went wrong while generating the answer' } };
    return;
  }

  const citedNumbers = extractCitedSourceNumbers(answer, sources.length);
  const citedChunkIds = citedNumbers.map((number) => sources[number - 1].chunkId);

  await prisma.query.update({
    where: { id: query.id },
    data: {
      answer,
      sourceChunkIds: citedChunkIds,
      promptTokens: usage?.promptTokenCount ?? null,
      completionTokens: usage?.candidatesTokenCount ?? null,
      status: 'COMPLETED',
    },
  });

  yield {
    event: 'done',
    data: {
      queryId: query.id,
      usage: {
        promptTokens: usage?.promptTokenCount ?? null,
        completionTokens: usage?.candidatesTokenCount ?? null,
      },
    },
  };
}

module.exports = { runQuery };
