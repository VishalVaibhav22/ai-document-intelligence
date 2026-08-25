const express = require('express');
const queryController = require('../controllers/query.controller');
const requireAuth = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { querySchema } = require('../validators/query.validators');

const router = express.Router();

router.post('/', requireAuth, validateBody(querySchema), queryController.query);

module.exports = router;
