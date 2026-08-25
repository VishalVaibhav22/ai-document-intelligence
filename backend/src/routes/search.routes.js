const express = require('express');
const searchController = require('../controllers/search.controller');
const requireAuth = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { searchSchema } = require('../validators/search.validators');

const router = express.Router();

router.post('/', requireAuth, validateBody(searchSchema), searchController.search);

module.exports = router;
