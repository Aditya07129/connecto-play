const express = require('express');
const router = express.Router();
const { createVenue, getVenue, listVenues, getNearbyVenues, getVenueSlots, createSlots, getOwnerVenues, updateVenue } = require('../controllers/venueController');
const { authenticate } = require('../middleware/auth');
const roleGuard = require('../middleware/roleGuard');
const validate = require('../middleware/validate');
const { createVenueSchema, createSlotsSchema } = require('../validators/venueValidator');

router.get('/nearby', authenticate, getNearbyVenues);
router.get('/owner', authenticate, roleGuard('VENUE_OWNER'), getOwnerVenues);
router.get('/', listVenues);
router.get('/:id', getVenue);
router.get('/:id/slots', getVenueSlots);
router.post('/', authenticate, roleGuard('VENUE_OWNER'), validate(createVenueSchema), createVenue);
router.post('/:id/slots', authenticate, roleGuard('VENUE_OWNER'), validate(createSlotsSchema), createSlots);
router.put('/:id', authenticate, roleGuard('VENUE_OWNER'), updateVenue);

module.exports = router;
