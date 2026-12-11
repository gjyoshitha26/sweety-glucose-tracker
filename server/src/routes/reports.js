const express = require('express');
const { getReports } = require('../controllers/reportsController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, getReports);

module.exports = router;
