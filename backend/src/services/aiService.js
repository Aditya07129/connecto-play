const prisma = require('../config/database');
const { haversineDistance, getBoundingBox, sortByDistance } = require('../utils/haversine');
const { cachedQuery } = require('../config/redis');

const SKILL_LEVELS = { BEGINNER: 1, INTERMEDIATE: 2, ADVANCED: 3, PRO: 4 };

class AIService {
  /**
   * Smart Player Matching
   * Score = w1*sportMatch + w2*skillProximity + w3*distanceScore + w4*activityScore
   */
  async getPlayerMatches(userId, { sportId, radiusKm = 50 }) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        userSports: { include: { sport: true } },
        matchParticipations: { where: { match: { status: 'COMPLETED' } } },
      },
    });

    if (!user?.profile?.latitude) return [];

    const userLat = parseFloat(user.profile.latitude);
    const userLng = parseFloat(user.profile.longitude);
    const bbox = getBoundingBox(userLat, userLng, radiusKm);

    // Get nearby players
    const profiles = await prisma.profile.findMany({
      where: {
        latitude: { gte: bbox.minLat, lte: bbox.maxLat },
        longitude: { gte: bbox.minLng, lte: bbox.maxLng },
        isAvailable: true,
        userId: { not: userId },
        user: { role: 'PLAYER' },
      },
      include: {
        user: {
          include: {
            userSports: { include: { sport: true } },
            matchParticipations: {
              where: {
                match: {
                  createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
                },
              },
            },
          },
        },
      },
    });

    const userSportIds = new Set(user.userSports.map((us) => us.sportId));
    const userActivity = user.matchParticipations.length;

    const scored = profiles.map((p) => {
      const pLat = parseFloat(p.latitude);
      const pLng = parseFloat(p.longitude);
      const distance = haversineDistance(userLat, userLng, pLat, pLng);

      // Sport match score
      const commonSports = p.user.userSports.filter((us) => userSportIds.has(us.sportId));
      const sportMatchScore = commonSports.length > 0 ? 1 : 0;

      // Skill proximity
      let skillProximity = 0;
      if (commonSports.length > 0 && sportId) {
        const userSkill = user.userSports.find((us) => us.sportId === sportId);
        const pSkill = commonSports.find((us) => us.sportId === sportId);
        if (userSkill && pSkill) {
          const diff = Math.abs(SKILL_LEVELS[userSkill.skillLevel] - SKILL_LEVELS[pSkill.skillLevel]);
          skillProximity = 1 - diff / 3;
        }
      } else if (commonSports.length > 0) {
        skillProximity = 0.7; // Default decent match
      }

      // Distance score (closer = better)
      const distanceScore = Math.max(0, 1 - distance / radiusKm);

      // Activity score
      const pActivity = p.user.matchParticipations.length;
      const maxActivity = Math.max(userActivity, pActivity, 1);
      const activityScore = pActivity / maxActivity;

      // Weighted final score
      const totalScore =
        0.3 * sportMatchScore +
        0.25 * skillProximity +
        0.25 * distanceScore +
        0.2 * activityScore;

      return {
        id: p.user.id,
        displayName: p.displayName,
        avatarUrl: p.avatarUrl,
        bio: p.bio,
        city: p.city,
        latitude: pLat,
        longitude: pLng,
        distance: Math.round(distance * 100) / 100,
        sports: p.user.userSports.map((us) => ({
          name: us.sport.name,
          icon: us.sport.icon,
          skillLevel: us.skillLevel,
        })),
        matchScore: Math.round(totalScore * 100),
        scoreBreakdown: {
          sportMatch: Math.round(sportMatchScore * 100),
          skillProximity: Math.round(skillProximity * 100),
          distance: Math.round(distanceScore * 100),
          activity: Math.round(activityScore * 100),
        },
        recentActivity: pActivity,
      };
    });

    return scored
      .filter((s) => s.matchScore > 0)
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 20);
  }

  /**
   * Match Recommendations
   * Suggest matches based on location, sport preference, and availability
   */
  async getMatchSuggestions(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        userSports: true,
      },
    });

    if (!user?.profile?.latitude) return [];

    const userLat = parseFloat(user.profile.latitude);
    const userLng = parseFloat(user.profile.longitude);
    const userSportIds = user.userSports.map((us) => us.sportId);

    const matches = await prisma.match.findMany({
      where: {
        status: 'OPEN',
        scheduledAt: { gte: new Date() },
        sportId: { in: userSportIds.length > 0 ? userSportIds : undefined },
        participants: { none: { userId } },
      },
      include: {
        sport: true,
        venue: true,
        creator: { include: { profile: true } },
        _count: { select: { participants: true } },
      },
    });

    const scored = matches.map((m) => {
      const mLat = parseFloat(m.latitude);
      const mLng = parseFloat(m.longitude);
      const distance = haversineDistance(userLat, userLng, mLat, mLng);

      // Sport preference match
      const sportMatch = userSportIds.includes(m.sportId) ? 1 : 0;

      // Distance score
      const distanceScore = Math.max(0, 1 - distance / 100);

      // Fill rate (prefer matches that need players)
      const fillRate = m._count.participants / m.maxPlayers;
      const fillScore = fillRate < 1 ? 1 - fillRate * 0.5 : 0;

      // Time proximity (sooner = higher priority)
      const hoursUntil = (new Date(m.scheduledAt) - new Date()) / (1000 * 60 * 60);
      const timeScore = Math.max(0, 1 - hoursUntil / (7 * 24)); // Within a week

      const totalScore =
        0.3 * sportMatch + 0.3 * distanceScore + 0.2 * fillScore + 0.2 * timeScore;

      return {
        ...m,
        latitude: mLat,
        longitude: mLng,
        distance: Math.round(distance * 100) / 100,
        slotsAvailable: m.maxPlayers - m._count.participants,
        recommendationScore: Math.round(totalScore * 100),
      };
    });

    return scored
      .sort((a, b) => b.recommendationScore - a.recommendationScore)
      .slice(0, 10);
  }

  /**
   * Venue Recommendations
   * Rank by: distance (40%) + price (30%) + popularity (30%)
   */
  async getVenueSuggestions(userId, { sportId, radiusKm = 50 }) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });

    if (!user?.profile?.latitude) return [];

    const userLat = parseFloat(user.profile.latitude);
    const userLng = parseFloat(user.profile.longitude);
    const bbox = getBoundingBox(userLat, userLng, radiusKm);

    const where = {
      isActive: true,
      latitude: { gte: bbox.minLat, lte: bbox.maxLat },
      longitude: { gte: bbox.minLng, lte: bbox.maxLng },
    };
    if (sportId) where.sportId = sportId;

    const venues = await prisma.venue.findMany({
      where,
      include: {
        sport: true,
        slots: {
          where: { isBooked: false, date: { gte: new Date() } },
          take: 1,
        },
      },
    });

    if (venues.length === 0) return [];

    const maxPrice = Math.max(...venues.map((v) => parseFloat(v.pricePerHour)));
    const maxBookings = Math.max(...venues.map((v) => v.totalBookings), 1);

    const scored = venues.map((v) => {
      const vLat = parseFloat(v.latitude);
      const vLng = parseFloat(v.longitude);
      const distance = haversineDistance(userLat, userLng, vLat, vLng);
      const price = parseFloat(v.pricePerHour);

      const distanceScore = Math.max(0, 1 - distance / radiusKm);
      const priceScore = 1 - price / maxPrice;
      const popularityScore = v.totalBookings / maxBookings;
      const availabilityBonus = v.slots.length > 0 ? 0.1 : 0;

      const totalScore =
        0.4 * distanceScore + 0.3 * priceScore + 0.3 * popularityScore + availabilityBonus;

      return {
        id: v.id,
        name: v.name,
        sport: v.sport,
        latitude: vLat,
        longitude: vLng,
        address: v.address,
        pricePerHour: price,
        rating: parseFloat(v.rating),
        totalBookings: v.totalBookings,
        hasAvailability: v.slots.length > 0,
        distance: Math.round(distance * 100) / 100,
        recommendationScore: Math.round(totalScore * 100),
        scoreBreakdown: {
          distance: Math.round(distanceScore * 100),
          price: Math.round(priceScore * 100),
          popularity: Math.round(popularityScore * 100),
        },
      };
    });

    return scored.sort((a, b) => b.recommendationScore - a.recommendationScore).slice(0, 10);
  }

  /**
   * Sponsor Matching
   * Rank players for sponsors by: performance (40%) + activity (30%) + sport match (30%)
   */
  async getSponsorMatches(sponsorUserId) {
    const sponsor = await prisma.sponsor.findUnique({
      where: { userId: sponsorUserId },
    });
    if (!sponsor) return [];

    const players = await prisma.user.findMany({
      where: { role: 'PLAYER' },
      include: {
        profile: true,
        userSports: { include: { sport: true } },
        matchParticipations: {
          include: { match: true },
        },
      },
    });

    const scored = players.map((p) => {
      // Sport interest match
      const sportNames = p.userSports.map((us) => us.sport.name);
      const commonInterests = sponsor.interests.filter((i) => sportNames.includes(i));
      const sportScore = commonInterests.length / Math.max(sponsor.interests.length, 1);

      // Activity
      const totalMatches = p.matchParticipations.length;
      const activityScore = Math.min(totalMatches / 20, 1); // Cap at 20 matches

      // Skill level
      const maxSkill = Math.max(
        ...p.userSports.map((us) => SKILL_LEVELS[us.skillLevel] || 1),
        1
      );
      const performanceScore = maxSkill / 4;

      const totalScore = 0.4 * performanceScore + 0.3 * activityScore + 0.3 * sportScore;

      return {
        id: p.id,
        profile: p.profile,
        sports: p.userSports.map((us) => ({
          name: us.sport.name,
          skillLevel: us.skillLevel,
        })),
        totalMatches,
        matchScore: Math.round(totalScore * 100),
      };
    });

    return scored
      .filter((s) => s.matchScore > 10)
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 15);
  }

  /**
   * Performance Analytics
   */
  async getPerformanceAnalytics(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        userSports: { include: { sport: true } },
        matchParticipations: {
          include: {
            match: {
              include: { sport: true, scorecards: true },
            },
          },
          orderBy: { joinedAt: 'desc' },
        },
      },
    });

    if (!user) return null;

    const matches = user.matchParticipations.map((mp) => mp.match);
    const totalMatches = matches.length;
    const completedMatches = matches.filter((m) => m.status === 'COMPLETED').length;

    // Monthly activity
    const monthlyActivity = {};
    matches.forEach((m) => {
      const month = new Date(m.scheduledAt).toISOString().slice(0, 7);
      monthlyActivity[month] = (monthlyActivity[month] || 0) + 1;
    });

    const months = Object.values(monthlyActivity);
    const avgMonthly = months.length > 0 ? months.reduce((s, v) => s + v, 0) / months.length : 0;
    const stdDev = months.length > 1
      ? Math.sqrt(months.reduce((sum, v) => sum + (v - avgMonthly) ** 2, 0) / months.length)
      : 0;

    // Consistency score (lower std dev = more consistent)
    const consistencyScore = months.length > 0 ? Math.max(0, 100 - stdDev * 20) : 0;

    // Sport breakdown
    const sportStats = {};
    matches.forEach((m) => {
      const sport = m.sport.name;
      if (!sportStats[sport]) {
        sportStats[sport] = { total: 0, completed: 0, icon: m.sport.icon };
      }
      sportStats[sport].total++;
      if (m.status === 'COMPLETED') sportStats[sport].completed++;
    });

    return {
      userId,
      displayName: user.profile?.displayName,
      totalMatches,
      completedMatches,
      participationRate: totalMatches > 0 ? Math.round((completedMatches / totalMatches) * 100) : 0,
      avgMatchesPerMonth: Math.round(avgMonthly * 10) / 10,
      consistencyScore: Math.round(consistencyScore),
      monthlyActivity,
      sportBreakdown: Object.entries(sportStats).map(([name, stats]) => ({
        sport: name,
        icon: stats.icon,
        total: stats.total,
        completed: stats.completed,
        completionRate: stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0,
      })),
      skills: user.userSports.map((us) => ({
        sport: us.sport.name,
        icon: us.sport.icon,
        level: us.skillLevel,
        numericLevel: SKILL_LEVELS[us.skillLevel],
      })),
    };
  }
}

module.exports = new AIService();
