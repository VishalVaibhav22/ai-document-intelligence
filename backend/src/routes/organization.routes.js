const express = require('express');
const organizationController = require('../controllers/organization.controller');
const requireAuth = require('../middleware/auth');

const router = express.Router();

router.get('/me', requireAuth, organizationController.getMyOrganization);

module.exports = router;
