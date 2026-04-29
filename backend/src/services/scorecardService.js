const prisma = require('../config/database');
const { AppError } = require('../middleware/errorHandler');
const { validateScoreUpdate } = require('../utils/scoreSchemas');

class ScorecardService {
  async getScorecard(matchId) {
    const scorecard = await prisma.scorecard.findUnique({
      where: { matchId },
      include: { match: { include: { sport: true } } },
    });

    if (!scorecard) throw new AppError(404, 'Scorecard not found');
    return scorecard;
  }

  /**
   * Update scorecard with optimistic locking.
   * Returns updated scorecard or throws if version mismatch.
   */
  async updateScorecard(matchId, userId, { scoreData, version }) {
    // Verify match exists and user is participant
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: {
        participants: true,
        sport: true,
      },
    });

    if (!match) throw new AppError(404, 'Match not found');

    const isParticipant = match.participants.some((p) => p.userId === userId);
    const isCreator = match.creatorId === userId;
    if (!isParticipant && !isCreator) {
      throw new AppError(403, 'Only match participants can update scores');
    }

    // Validate score data
    const validation = validateScoreUpdate(match.sport.name, scoreData);
    if (!validation.valid) {
      throw new AppError(400, `Invalid score data: ${validation.error}`);
    }

    // Optimistic lock update
    try {
      const updated = await prisma.scorecard.update({
        where: { matchId, version },
        data: {
          scoreData,
          version: { increment: 1 },
          updatedBy: userId,
        },
      });

      return updated;
    } catch (error) {
      if (error.code === 'P2025') {
        throw new AppError(409, 'Scorecard was modified by another user. Please refresh and try again.');
      }
      throw error;
    }
  }
}

module.exports = new ScorecardService();
