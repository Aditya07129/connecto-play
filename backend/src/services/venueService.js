const prisma = require('../config/database');
const { AppError } = require('../middleware/errorHandler');
const { getBoundingBox, sortByDistance } = require('../utils/haversine');
const { cachedQuery, invalidateCache } = require('../config/redis');

class VenueService {
  async createVenue(ownerId, data) {
    const venue = await prisma.venue.create({
      data: { ownerId, ...data },
      include: { sport: true, owner: { include: { profile: true } } },
    });

    await invalidateCache('venues:*');
    return venue;
  }

  async getVenue(id) {
    const venue = await prisma.venue.findUnique({
      where: { id },
      include: {
        sport: true,
        owner: { include: { profile: true } },
        slots: {
          where: { date: { gte: new Date() } },
          orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
        },
      },
    });

    if (!venue) throw new AppError(404, 'Venue not found');
    return venue;
  }

  async listVenues({ sportId, minPrice, maxPrice, page = 1, limit = 20 }) {
    const where = { isActive: true };
    if (sportId) where.sportId = sportId;
    if (minPrice || maxPrice) {
      where.pricePerHour = {};
      if (minPrice) where.pricePerHour.gte = minPrice;
      if (maxPrice) where.pricePerHour.lte = maxPrice;
    }

    const [venues, total] = await prisma.$transaction([
      prisma.venue.findMany({
        where,
        include: { sport: true },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { rating: 'desc' },
      }),
      prisma.venue.count({ where }),
    ]);

    return { venues, total, page, totalPages: Math.ceil(total / limit) };
  }

  async getNearbyVenues(userLat, userLng, radiusKm = 50, sportId = null) {
    const cacheKey = `venues:nearby:${userLat.toFixed(2)}:${userLng.toFixed(2)}:${radiusKm}:${sportId}`;

    return cachedQuery(cacheKey, 120, async () => {
      const bbox = getBoundingBox(userLat, userLng, radiusKm);

      const where = {
        isActive: true,
        latitude: { gte: bbox.minLat, lte: bbox.maxLat },
        longitude: { gte: bbox.minLng, lte: bbox.maxLng },
      };
      if (sportId) where.sportId = sportId;

      const venues = await prisma.venue.findMany({
        where,
        include: { sport: true },
      });

      return sortByDistance(
        venues.map((v) => ({
          ...v,
          latitude: parseFloat(v.latitude),
          longitude: parseFloat(v.longitude),
          pricePerHour: parseFloat(v.pricePerHour),
        })),
        userLat,
        userLng
      );
    });
  }

  async getVenueSlots(venueId, date) {
    const where = { venueId };
    if (date) {
      const d = new Date(date);
      where.date = d;
    } else {
      where.date = { gte: new Date() };
    }

    return prisma.venueSlot.findMany({
      where,
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }

  async createSlots(venueId, ownerId, { date, slots }) {
    // Verify ownership
    const venue = await prisma.venue.findUnique({ where: { id: venueId } });
    if (!venue) throw new AppError(404, 'Venue not found');
    if (venue.ownerId !== ownerId) throw new AppError(403, 'Not venue owner');

    const created = [];
    for (const slot of slots) {
      try {
        const s = await prisma.venueSlot.create({
          data: {
            venueId,
            date: new Date(date),
            startTime: slot.startTime,
            endTime: slot.endTime,
          },
        });
        created.push(s);
      } catch (error) {
        if (error.code === 'P2002') continue; // Skip duplicates
        throw error;
      }
    }

    return created;
  }

  async getOwnerVenues(ownerId) {
    return prisma.venue.findMany({
      where: { ownerId },
      include: { sport: true, _count: { select: { slots: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateVenue(venueId, ownerId, data) {
    const venue = await prisma.venue.findUnique({ where: { id: venueId } });
    if (!venue) throw new AppError(404, 'Venue not found');
    if (venue.ownerId !== ownerId) throw new AppError(403, 'Not venue owner');

    const updated = await prisma.venue.update({
      where: { id: venueId },
      data,
      include: { sport: true },
    });

    await invalidateCache('venues:*');
    return updated;
  }
}

module.exports = new VenueService();
