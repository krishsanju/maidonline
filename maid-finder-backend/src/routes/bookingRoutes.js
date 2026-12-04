const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { authenticateToken, isCustomer, isMaid } = require('../middleware/authMiddleware');

// POST /api/bookings - Create a booking request
router.post('/', authenticateToken, isCustomer, bookingController.createBooking);

// GET /api/bookings/:id - Get a booking by ID
router.get('/:id', authenticateToken, bookingController.getBookingById);

// PUT /api/bookings/:id/respond - Respond to a booking request
router.put('/:id/respond', authenticateToken, isMaid, bookingController.respondToBooking);

// PUT /api/bookings/:id/start - Start a job
router.put('/:id/start', authenticateToken, bookingController.startJob);

// PUT /api/bookings/:id/end - End a job
router.put('/:id/end', authenticateToken, bookingController.endJob);

module.exports = router;