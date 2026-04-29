const scorecardService = require('../services/scorecardService');

const getScorecard = async (req, res, next) => {
  try {
    const result = await scorecardService.getScorecard(req.params.matchId);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const updateScorecard = async (req, res, next) => {
  try {
    const result = await scorecardService.updateScorecard(
      req.params.matchId,
      req.user.id,
      req.body
    );
    // Emit live score update via Socket.IO
    const io = req.app.get('io');
    if (io) {
      io.to(`match:${req.params.matchId}`).emit('score:update', {
        matchId: req.params.matchId,
        scoreData: result.scoreData,
        version: result.version,
        updatedBy: req.user.id,
      });
    }
    res.json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = { getScorecard, updateScorecard };
