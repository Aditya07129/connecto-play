const prisma = require('../config/database');
const { AppError } = require('../middleware/errorHandler');
const { getBoundingBox, sortByDistance } = require('../utils/haversine');
const { cachedQuery, invalidateCache } = require('../config/redis');
const { getScoreTemplate } = require('../utils/scoreSchemas');

class MatchService {
  async createMatch(creatorId, data) {
    const match = await prisma.match.create({
      data: {
        creatorId,
        ...data,
      },
      include: { sport: true, venue: true, creator: { include: { profile: true } } },
    });

    // Auto-join creator
    await prisma.matchParticipant.create({
      data: {
        matchId: match.id,
        userId: creatorId,
        team: 'TEAM_A',
      },
    });

    // Create match chat
    await prisma.chat.create({
      data: {
        type: 'MATCH',
        matchId: match.id,
        name: `${match.title} Chat`,
      },
    });

    // Create scorecard with sport template
    const sportName = match.sport.name;
    await prisma.scorecard.create({
      data: {
        matchId: match.id,
        sportType: sportName,
        scoreData: getScoreTemplate(sportName),
      },
    });

    await invalidateCache('matches:*');
    return match;
  }

  async getMatch(id) {
    const match = await prisma.match.findUnique({
      where: { id },
      include: {
        sport: true,
        venue: true,
        creator: { include: { profile: true } },
        participants: {
          include: { user: { include: { profile: true } } },
          orderBy: { joinedAt: 'asc' },
        },
        scorecards: true,
        chat: true,
      },
    });

    if (!match) throw new AppError(404, 'Match not found');
    return match;
  }

  async listMatches({ sportId, status, page = 1, limit = 20 }) {
    const where = {};
    if (sportId) where.sportId = sportId;
    if (status) where.status = status;

    const [matches, total] = await prisma.$transaction([
      prisma.match.findMany({
        where,
        include: {
          sport: true,
          venue: true,
          creator: { include: { profile: true } },
          _count: { select: { participants: true } },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { scheduledAt: 'asc' },
      }),
      prisma.match.count({ where }),
    ]);

    return { matches, total, page, totalPages: Math.ceil(total / limit) };
  }

  async getNearbyMatches(userLat, userLng, radiusKm = 50, sportId = null) {
    const bbox = getBoundingBox(userLat, userLng, radiusKm);

    const where = {
      status: 'OPEN',
      scheduledAt: { gte: new Date() },
      latitude: { gte: bbox.minLat, lte: bbox.maxLat },
      longitude: { gte: bbox.minLng, lte: bbox.maxLng },
    };
    if (sportId) where.sportId = sportId;

    const matches = await prisma.match.findMany({
      where,
      include: {
        sport: true,
        venue: true,
        creator: { include: { profile: true } },
        _count: { select: { participants: true } },
      },
    });

    return sortByDistance(
      matches.map((m) => ({
        ...m,
        latitude: parseFloat(m.latitude),
        longitude: parseFloat(m.longitude),
      })),
      userLat,
      userLng
    );
  }

  async joinMatch(matchId, userId, team = 'NONE') {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: { _count: { select: { participants: true } } },
    });

    if (!match) throw new AppError(404, 'Match not found');
    if (match.status !== 'OPEN') throw new AppError(400, 'Match is not open for joining');
    if (match._count.participants >= match.maxPlayers) {
      throw new AppError(400, 'Match is full');
    }

    const participant = await prisma.matchParticipant.create({
      data: { matchId, userId, team },
      include: { user: { include: { profile: true } } },
    });

    // Auto-join match chat
    const chat = await prisma.chat.findUnique({ where: { matchId } });
    if (chat) {
      await prisma.chatMember.upsert({
        where: { chatId_userId: { chatId: chat.id, userId } },
        update: {},
        create: { chatId: chat.id, userId },
      });
    }

    return participant;
  }

  async leaveMatch(matchId, userId) {
    const match = await prisma.match.findUnique({ where: { id: matchId } });
    if (!match) throw new AppError(404, 'Match not found');
    if (match.creatorId === userId) throw new AppError(400, 'Creator cannot leave match');

    await prisma.matchParticipant.deleteMany({
      where: { matchId, userId },
    });

    return { success: true };
  }

  async updateMatchStatus(matchId, userId, status) {
    const match = await prisma.match.findUnique({ where: { id: matchId } });
    if (!match) throw new AppError(404, 'Match not found');
    if (match.creatorId !== userId) throw new AppError(403, 'Only creator can update status');

    return prisma.match.update({
      where: { id: matchId },
      data: { status },
      include: { sport: true },
    });
  }
}

module.exports = new MatchService();
