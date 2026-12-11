const express = require('express');
const { list, create, update, remove } = require('../controllers/readingsController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Every readings route needs a logged-in user and only touches that user's rows.
router.use(requireAuth);

router.get('/', list);
router.post('/', create);
router.put('/:id', update);
router.delete('/:id', remove);

module.exports = router;
