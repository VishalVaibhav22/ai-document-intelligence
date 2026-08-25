const { GoogleGenAI } = require('@google/genai');
const env = require('../config/env');

const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

// Returns an async generator of response chunks. Aborting abortSignal
// stops the stream from the client side.
function streamAnswer(systemInstruction, prompt, abortSignal) {
  return ai.models.generateContentStream({
    model: env.LLM_MODEL,
    contents: prompt,
    config: {
      systemInstruction,
      temperature: env.LLM_TEMPERATURE,
      maxOutputTokens: env.LLM_MAX_OUTPUT_TOKENS,
      abortSignal,
    },
  });
}

module.exports = { streamAnswer };
