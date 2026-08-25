const { hybridSearch } = require('../services/hybrid');

// Temporary endpoint for inspecting retrieval results directly, without
// an LLM in front of them yet.
async function search(req, res) {
  const results = await hybridSearch(req.user.organizationId, req.body.question);
  res.json({ results });
}

module.exports = { search };
