const Joi = require('joi');

const createVenueSchema = Joi.object({
  name: Joi.string().min(3).max(200).required(),
  sportId: Joi.string().uuid().required(),
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required(),
  address: Joi.string().min(5).max(500).required(),
  pricePerHour: Joi.number().positive().max(100000).required(),
  description: Joi.string().max(2000).allow('', null),
  images: Joi.array().items(Joi.string().uri()).max(10).default([]),
});

const createSlotsSchema = Joi.object({
  date: Joi.date().iso().required(),
  slots: Joi.array().items(
    Joi.object({
      startTime: Joi.string().pattern(/^([01]\d|2[0-3]):([0-5]\d)$/).required(),
      endTime: Joi.string().pattern(/^([01]\d|2[0-3]):([0-5]\d)$/).required(),
    })
  ).min(1).max(24).required(),
});

module.exports = { createVenueSchema, createSlotsSchema };
