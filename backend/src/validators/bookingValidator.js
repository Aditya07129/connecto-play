const Joi = require('joi');

const createBookingSchema = Joi.object({
  venueSlotId: Joi.string().uuid().required(),
  matchId: Joi.string().uuid().allow(null),
  idempotencyKey: Joi.string().uuid().required(),
});

module.exports = { createBookingSchema };
