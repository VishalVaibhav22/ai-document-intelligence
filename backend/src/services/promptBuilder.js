function estimateTokens(text) {
  return Math.ceil(text.length / 4);
}

// Keeps the best-ranked chunks first, stopping once adding the next one
// would exceed the token budget.
function selectContextChunks(results, tokenBudget) {
  const selected = [];
  let totalTokens = 0;

  for (const result of results) {
    const tokens = estimateTokens(result.content);
    if (totalTokens + tokens > tokenBudget) break;
    selected.push(result);
    totalTokens += tokens;
  }

  return selected;
}

const REFUSAL_MESSAGE = "I couldn't find that in your documents.";

const SYSTEM_INSTRUCTION = `You are a document assistant.

Rules:
- Answer the user's question using ONLY the provided context.
- Do not use outside knowledge.
- If the context does not contain the answer, say exactly: "${REFUSAL_MESSAGE}"
- Cite statements using [1], [2], etc.
- Place citations immediately after the claim they support.
- Do not invent filenames, page numbers, or source names.
- Be concise.`;

// Numbers the context passages instead of including real filenames/pages,
// so the model can only ever cite by number, not invent source metadata.
function buildPrompt(question, contextChunks) {
  const context = contextChunks.map((chunk, index) => `[${index + 1}] ${chunk.content}`).join('\n\n');

  const prompt = `CONTEXT:\n${context}\n\nUSER:\n${question}`;

  return { systemInstruction: SYSTEM_INSTRUCTION, prompt };
}

module.exports = { selectContextChunks, buildPrompt, REFUSAL_MESSAGE };
