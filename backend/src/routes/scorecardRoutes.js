const express = require('express');
const router = express.Router();
const { getScorecard, updateScorecard } = require('../controllers/scorecardController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { updateScoreSchema } = require('../validators/scorecardValidator');

router.get('/:matchId', getScorecard);
router.put('/:matchId', authenticate, validate(updateScoreSchema), updateScorecard);

module.exports = router;
