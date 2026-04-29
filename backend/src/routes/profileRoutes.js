const express = require('express');
const router = express.Router();
const { getProfile, updateProfile, setSports, getNearbyPlayers, getAllSports } = require('../controllers/profileController');
const { authenticate } = require('../middleware/auth');

router.get('/sports', getAllSports);
router.get('/nearby', authenticate, getNearbyPlayers);
router.get('/:id', getProfile);
router.put('/', authenticate, updateProfile);
router.post('/sports', authenticate, setSports);

module.exports = router;
