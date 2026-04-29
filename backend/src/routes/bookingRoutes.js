const express = require('express');
const router = express.Router();
const { createBooking, verifyPayment, cancelBooking, getUserBookings, getVenueBookings } = require('../controllers/bookingController');
const { authenticate } = require('../middleware/auth');
const roleGuard = require('../middleware/roleGuard');
const validate = require('../middleware/validate');
const { createBookingSchema } = require('../validators/bookingValidator');

router.post('/', authenticate, validate(createBookingSchema), createBooking);
router.post('/verify', authenticate, verifyPayment);
router.get('/my', authenticate, getUserBookings);
router.put('/:id/cancel', authenticate, cancelBooking);
router.get('/venue/:venueId', authenticate, roleGuard('VENUE_OWNER'), getVenueBookings);

module.exports = router;
