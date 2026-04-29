const prisma = require('../config/database');
const { AppError } = require('../middleware/errorHandler');
const { acquireLock, releaseLock } = require('../config/redis');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const config = require('../config/env');
const logger = require('../utils/logger');

const razorpay = new Razorpay({
  key_id: config.razorpay.keyId,
  key_secret: config.razorpay.keySecret,
});

class BookingService {
  /**
   * Create booking + Razorpay order.
   * Flow: lock slot → validate → create booking (PENDING) → create Razorpay order → return
   */
  async createBooking(userId, { venueSlotId, matchId, idempotencyKey }) {
    // 1. Idempotency check
    const existingPayment = await prisma.payment.findUnique({
      where: { idempotencyKey },
      include: { booking: true },
    });
    if (existingPayment) {
      logger.info(`Idempotent request: returning existing booking ${existingPayment.bookingId}`);
      return {
        booking: existingPayment.booking,
        payment: existingPayment,
        razorpayOrderId: existingPayment.razorpayOrderId,
      };
    }

    // 2. Acquire distributed lock on slot
    const lockKey = `slot:${venueSlotId}`;
    const locked = await acquireLock(lockKey, config.booking.lockTTLSeconds);
    if (!locked) {
      throw new AppError(409, 'This slot is currently being booked by another user. Please try again.');
    }

    try {
      // 3. Verify slot availability within transaction
      const result = await prisma.$transaction(async (tx) => {
        const slot = await tx.venueSlot.findUnique({
          where: { id: venueSlotId },
          include: { venue: true },
        });

        if (!slot) throw new AppError(404, 'Slot not found');
        if (slot.isBooked) throw new AppError(409, 'Slot already booked');

        const totalAmount = parseFloat(slot.venue.pricePerHour);

        // Create booking
        const booking = await tx.booking.create({
          data: {
            userId,
            venueSlotId,
            matchId,
            status: 'PENDING',
            totalAmount,
          },
          include: { venueSlot: { include: { venue: true } } },
        });

        // Create Razorpay order
        const razorpayOrder = await razorpay.orders.create({
          amount: Math.round(totalAmount * 100), // Amount in paise
          currency: 'INR',
          receipt: booking.id,
          notes: {
            bookingId: booking.id,
            venueSlotId,
            userId,
          },
        });

        // Create payment record
        const payment = await tx.payment.create({
          data: {
            bookingId: booking.id,
            userId,
            razorpayOrderId: razorpayOrder.id,
            amount: totalAmount,
            status: 'CREATED',
            idempotencyKey,
          },
        });

        // Mark slot as booked (reserved during payment)
        await tx.venueSlot.update({
          where: { id: venueSlotId, version: slot.version },
          data: { isBooked: true, version: { increment: 1 } },
        });

        return { booking, payment, razorpayOrderId: razorpayOrder.id };
      });

      return result;
    } catch (error) {
      // Release lock on failure
      await releaseLock(lockKey);
      throw error;
    }
  }

  /**
   * Verify Razorpay payment signature and confirm booking.
   */
  async verifyPayment({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
    // 1. Find payment record
    const payment = await prisma.payment.findUnique({
      where: { razorpayOrderId },
      include: { booking: { include: { venueSlot: true } } },
    });

    if (!payment) throw new AppError(404, 'Payment not found');
    if (payment.status === 'CAPTURED') {
      return { booking: payment.booking, payment, alreadyVerified: true };
    }

    // 2. Verify signature
    const body = razorpayOrderId + '|' + razorpayPaymentId;
    const expectedSignature = crypto
      .createHmac('sha256', config.razorpay.keySecret)
      .update(body)
      .digest('hex');

    const isValid = expectedSignature === razorpaySignature;

    if (!isValid) {
      // Payment failed — rollback
      await this.handlePaymentFailure(payment.id, payment.booking.id, payment.booking.venueSlotId);
      throw new AppError(400, 'Payment verification failed: invalid signature');
    }

    // 3. Confirm booking in transaction
    const result = await prisma.$transaction(async (tx) => {
      const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: {
          razorpayPaymentId,
          razorpaySignature,
          status: 'CAPTURED',
        },
      });

      const updatedBooking = await tx.booking.update({
        where: { id: payment.bookingId },
        data: { status: 'CONFIRMED' },
        include: { venueSlot: { include: { venue: true } } },
      });

      // Increment venue booking count
      await tx.venue.update({
        where: { id: updatedBooking.venueSlot.venueId },
        data: { totalBookings: { increment: 1 } },
      });

      return { booking: updatedBooking, payment: updatedPayment };
    });

    // Release the slot lock
    await releaseLock(`slot:${payment.booking.venueSlotId}`);

    logger.info(`Booking ${payment.bookingId} confirmed with payment ${razorpayPaymentId}`);
    return result;
  }

  /**
   * Handle payment failure — rollback booking and release slot.
   */
  async handlePaymentFailure(paymentId, bookingId, venueSlotId) {
    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: paymentId },
        data: { status: 'FAILED' },
      });

      await tx.booking.update({
        where: { id: bookingId },
        data: { status: 'CANCELLED' },
      });

      await tx.venueSlot.update({
        where: { id: venueSlotId },
        data: { isBooked: false, version: { increment: 1 } },
      });
    });

    await releaseLock(`slot:${venueSlotId}`);
    logger.warn(`Booking ${bookingId} cancelled due to payment failure`);
  }

  /**
   * Cancel booking and release slot.
   */
  async cancelBooking(bookingId, userId) {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { venueSlot: true },
    });

    if (!booking) throw new AppError(404, 'Booking not found');
    if (booking.userId !== userId) throw new AppError(403, 'Not your booking');
    if (booking.status === 'CANCELLED') throw new AppError(400, 'Already cancelled');

    await prisma.$transaction(async (tx) => {
      await tx.booking.update({
        where: { id: bookingId },
        data: { status: 'CANCELLED' },
      });

      await tx.venueSlot.update({
        where: { id: booking.venueSlotId },
        data: { isBooked: false, version: { increment: 1 } },
      });

      // Update payment status if exists
      await tx.payment.updateMany({
        where: { bookingId },
        data: { status: 'REFUNDED' },
      });
    });

    return { success: true, message: 'Booking cancelled' };
  }

  async getUserBookings(userId) {
    return prisma.booking.findMany({
      where: { userId },
      include: {
        venueSlot: { include: { venue: { include: { sport: true } } } },
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getVenueBookings(venueId, ownerId) {
    const venue = await prisma.venue.findUnique({ where: { id: venueId } });
    if (!venue) throw new AppError(404, 'Venue not found');
    if (venue.ownerId !== ownerId) throw new AppError(403, 'Not venue owner');

    return prisma.booking.findMany({
      where: { venueSlot: { venueId } },
      include: {
        venueSlot: true,
        user: { include: { profile: true } },
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}

module.exports = new BookingService();
