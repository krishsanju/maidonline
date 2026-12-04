const express = require('express');
const router = express.Router();
const maidController = require('../controllers/maidController');
const { authenticateToken, isMaid } = require('../middleware/authMiddleware');

router.put('/profile', authenticateToken, isMaid, maidController.updateProfile);
router.put('/availability', authenticateToken, isMaid, maidController.updateAvailability);
router.put('/location', authenticateToken, isMaid, maidController.updateLocation);

module.exports = router;