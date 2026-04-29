const prisma = require('../config/database');
const { AppError } = require('../middleware/errorHandler');
const { getBoundingBox, sortByDistance } = require('../utils/haversine');
const { cachedQuery, invalidateCache } = require('../config/redis');

class ProfileService {
  async getProfile(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        userSports: { include: { sport: true } },
        matchParticipations: {
          include: { match: { include: { sport: true } } },
          take: 10,
          orderBy: { joinedAt: 'desc' },
        },
      },
    });

    if (!user) throw new AppError(404, 'User not found');

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      profile: user.profile,
      sports: user.userSports.map((us) => ({
        ...us.sport,
        skillLevel: us.skillLevel,
      })),
      recentMatches: user.matchParticipations.map((mp) => mp.match),
    };
  }

  async updateProfile(userId, data) {
    const profile = await prisma.profile.upsert({
      where: { userId },
      update: data,
      create: { userId, displayName: data.displayName || 'Player', ...data },
    });

    await invalidateCache('nearby:*');
    return profile;
  }

  async setSports(userId, sports) {
    // sports = [{ sportId, skillLevel }]
    await prisma.userSport.deleteMany({ where: { userId } });

    const userSports = await Promise.all(
      sports.map((s) =>
        prisma.userSport.create({
          data: { userId, sportId: s.sportId, skillLevel: s.skillLevel },
          include: { sport: true },
        })
      )
    );

    return userSports;
  }

  async getNearbyPlayers(userLat, userLng, radiusKm = 50, sportId = null, skillLevel = null) {
    const cacheKey = `nearby:players:${userLat}:${userLng}:${radiusKm}:${sportId}:${skillLevel}`;

    return cachedQuery(cacheKey, 60, async () => {
      const bbox = getBoundingBox(userLat, userLng, radiusKm);

      const where = {
        latitude: { gte: bbox.minLat, lte: bbox.maxLat },
        longitude: { gte: bbox.minLng, lte: bbox.maxLng },
        isAvailable: true,
        user: { role: 'PLAYER' },
      };

      const profiles = await prisma.profile.findMany({
        where,
        include: {
          user: {
            include: {
              userSports: {
                include: { sport: true },
                ...(sportId && { where: { sportId } }),
              },
            },
          },
        },
      });

      let results = profiles
        .filter((p) => {
          if (sportId && p.user.userSports.length === 0) return false;
          if (skillLevel) {
            return p.user.userSports.some((us) => us.skillLevel === skillLevel);
          }
          return true;
        })
        .map((p) => ({
          id: p.user.id,
          displayName: p.displayName,
          bio: p.bio,
          avatarUrl: p.avatarUrl,
          latitude: parseFloat(p.latitude),
          longitude: parseFloat(p.longitude),
          city: p.city,
          isAvailable: p.isAvailable,
          sports: p.user.userSports.map((us) => ({
            name: us.sport.name,
            icon: us.sport.icon,
            skillLevel: us.skillLevel,
          })),
        }));

      results = sortByDistance(results, userLat, userLng);
      return results;
    });
  }

  async getAllSports() {
    return cachedQuery('sports:all', 3600, () => prisma.sport.findMany({ orderBy: { name: 'asc' } }));
  }
}

module.exports = new ProfileService();
