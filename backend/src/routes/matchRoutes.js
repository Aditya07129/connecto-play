const express = require('express');
const router = express.Router();
const { createMatch, getMatch, listMatches, getNearbyMatches, joinMatch, leaveMatch, updateStatus } = require('../controllers/matchController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createMatchSchema, joinMatchSchema } = require('../validators/matchValidator');

router.get('/nearby', authenticate, getNearbyMatches);
router.get('/', listMatches);
router.get('/:id', getMatch);
router.post('/', authenticate, validate(createMatchSchema), createMatch);
router.post('/:id/join', authenticate, validate(joinMatchSchema), joinMatch);
router.post('/:id/leave', authenticate, leaveMatch);
router.put('/:id/status', authenticate, updateStatus);

module.exports = router;
