const bookingService = require('../services/bookingService');

const createBooking = async (req, res, next) => {
  try {
    const result = await bookingService.createBooking(req.user.id, req.body);
    res.status(201).json({
      booking: result.booking,
      razorpayOrderId: result.razorpayOrderId,
      amount: parseFloat(result.booking.totalAmount) * 100,
      currency: 'INR',
    });
  } catch (error) {
    next(error);
  }
};

const verifyPayment = async (req, res, next) => {
  try {
    const result = await bookingService.verifyPayment(req.body);
    res.json({
      success: true,
      booking: result.booking,
      ...(result.alreadyVerified && { message: 'Payment was already verified' }),
    });
  } catch (error) {
    next(error);
  }
};

const cancelBooking = async (req, res, next) => {
  try {
    const result = await bookingService.cancelBooking(req.params.id, req.user.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const getUserBookings = async (req, res, next) => {
  try {
    const result = await bookingService.getUserBookings(req.user.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const getVenueBookings = async (req, res, next) => {
  try {
    const result = await bookingService.getVenueBookings(req.params.venueId, req.user.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = { createBooking, verifyPayment, cancelBooking, getUserBookings, getVenueBookings };
