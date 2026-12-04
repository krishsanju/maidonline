const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { authenticateToken, isCustomer, isMaid } = require('../middleware/authMiddleware');

// POST /api/bookings - Create a booking request
router.post('/', authenticateToken, isCustomer, bookingController.createBooking);

// PUT /api/bookings/:id/respond - Respond to a booking request
router.put('/:id/respond', authenticateToken, isMaid, bookingController.respondToBooking);

module.exports = router;