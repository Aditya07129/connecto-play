const express = require('express');
const router = express.Router();

router.use('/auth', require('./authRoutes'));
router.use('/profiles', require('./profileRoutes'));
router.use('/venues', require('./venueRoutes'));
router.use('/bookings', require('./bookingRoutes'));
router.use('/matches', require('./matchRoutes'));
router.use('/scorecards', require('./scorecardRoutes'));
router.use('/chats', require('./chatRoutes'));
router.use('/sponsors', require('./sponsorRoutes'));
router.use('/ai', require('./aiRoutes'));

// Payment routes (aliases)
router.post('/payments/create-order', require('../middleware/auth').authenticate, require('../controllers/bookingController').createBooking);
router.post('/payments/verify', require('../middleware/auth').authenticate, require('../controllers/bookingController').verifyPayment);

// Health check
router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), service: 'playconnect-api' });
});

module.exports = router;
