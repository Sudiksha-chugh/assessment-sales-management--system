const express = require('express');
const router = express.Router();
const salesController = require('../controllers/salesController');

router.get('/', salesController.getSales);
router.get('/stats', salesController.getStats);
router.get('/filter-options', salesController.getFilterOptions);

module.exports = router;