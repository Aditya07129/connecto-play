const express = require('express');
const router = express.Router();
const { createSponsorProfile, browsePlayers, requestSponsorship, getSponsorRequests, getPlayerRequests, updateRequestStatus, listSponsors } = require('../controllers/sponsorController');
const { authenticate } = require('../middleware/auth');
const roleGuard = require('../middleware/roleGuard');

router.get('/list', listSponsors);
router.get('/players', authenticate, roleGuard('SPONSOR'), browsePlayers);
router.post('/profile', authenticate, roleGuard('SPONSOR'), createSponsorProfile);
router.post('/request', authenticate, requestSponsorship);
router.get('/requests', authenticate, getSponsorRequests);
router.get('/my-requests', authenticate, getPlayerRequests);
router.put('/requests/:id', authenticate, roleGuard('SPONSOR'), updateRequestStatus);

module.exports = router;
