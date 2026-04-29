const express = require('express');
const router = express.Router();
const { getPlayerMatch, getMatchSuggestions, getVenueSuggestions, getSponsorMatch, getPerformanceAnalytics } = require('../controllers/aiController');
const { authenticate } = require('../middleware/auth');

router.get('/player-match', authenticate, getPlayerMatch);
router.get('/match-suggestions', authenticate, getMatchSuggestions);
router.get('/venue-suggestions', authenticate, getVenueSuggestions);
router.get('/sponsor-match', authenticate, getSponsorMatch);
router.get('/performance/:userId?', authenticate, getPerformanceAnalytics);

module.exports = router;
