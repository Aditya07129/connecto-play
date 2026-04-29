const prisma = require('../config/database');
const { AppError } = require('../middleware/errorHandler');

class SponsorService {
  async createSponsorProfile(userId, data) {
    const sponsor = await prisma.sponsor.upsert({
      where: { userId },
      update: data,
      create: { userId, ...data },
    });
    return sponsor;
  }

  async browsePlayers({ sportName, minSkill, page = 1, limit = 20 }) {
    const where = { role: 'PLAYER' };

    const players = await prisma.user.findMany({
      where,
      include: {
        profile: true,
        userSports: {
          include: { sport: true },
          ...(sportName && { where: { sport: { name: sportName } } }),
        },
        matchParticipations: {
          include: { match: true },
        },
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    // Filter and enrich with stats
    return players
      .filter((p) => {
        if (sportName && p.userSports.length === 0) return false;
        if (minSkill) {
          const levels = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'PRO'];
          return p.userSports.some(
            (us) => levels.indexOf(us.skillLevel) >= levels.indexOf(minSkill)
          );
        }
        return true;
      })
      .map((p) => ({
        id: p.id,
        profile: p.profile,
        sports: p.userSports.map((us) => ({
          name: us.sport.name,
          icon: us.sport.icon,
          skillLevel: us.skillLevel,
        })),
        stats: {
          totalMatches: p.matchParticipations.length,
          completedMatches: p.matchParticipations.filter(
            (mp) => mp.match.status === 'COMPLETED'
          ).length,
        },
      }));
  }

  async requestSponsorship(playerId, sponsorId, message) {
    const sponsor = await prisma.sponsor.findUnique({ where: { id: sponsorId } });
    if (!sponsor) throw new AppError(404, 'Sponsor not found');

    const request = await prisma.sponsorshipRequest.create({
      data: { playerId, sponsorId, message },
      include: {
        player: { include: { profile: true } },
        sponsor: true,
      },
    });

    return request;
  }

  async getSponsorRequests(sponsorUserId) {
    const sponsor = await prisma.sponsor.findUnique({ where: { userId: sponsorUserId } });
    if (!sponsor) throw new AppError(404, 'Sponsor profile not found');

    return prisma.sponsorshipRequest.findMany({
      where: { sponsorId: sponsor.id },
      include: {
        player: {
          include: {
            profile: true,
            userSports: { include: { sport: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getPlayerRequests(playerId) {
    return prisma.sponsorshipRequest.findMany({
      where: { playerId },
      include: { sponsor: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateRequestStatus(requestId, sponsorUserId, status) {
    const sponsor = await prisma.sponsor.findUnique({ where: { userId: sponsorUserId } });
    if (!sponsor) throw new AppError(404, 'Sponsor profile not found');

    const request = await prisma.sponsorshipRequest.findUnique({ where: { id: requestId } });
    if (!request) throw new AppError(404, 'Request not found');
    if (request.sponsorId !== sponsor.id) throw new AppError(403, 'Not your request');

    return prisma.sponsorshipRequest.update({
      where: { id: requestId },
      data: { status },
    });
  }

  async listSponsors() {
    return prisma.sponsor.findMany({
      include: {
        user: { include: { profile: true } },
        _count: { select: { requests: true } },
      },
    });
  }
}

module.exports = new SponsorService();
