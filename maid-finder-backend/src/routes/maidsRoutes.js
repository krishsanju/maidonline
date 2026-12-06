const express = require('express');
const router = express.Router();
const maidController = require('../controllers/maidController');

router.get('/search', maidController.searchAvailableMaids);

module.exports = router;