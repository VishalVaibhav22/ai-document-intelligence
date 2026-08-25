const express = require('express');
const multer = require('multer');
const documentController = require('../controllers/document.controller');
const requireAuth = require('../middleware/auth');
const { MAX_FILE_SIZE_BYTES } = require('../utils/fileValidation');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
});

const router = express.Router();

router.use(requireAuth);

router.post('/', upload.single('file'), documentController.upload);
router.get('/', documentController.list);
router.get('/:id', documentController.getById);
router.delete('/:id', documentController.remove);
router.post('/:id/retry', documentController.retry);

module.exports = router;
