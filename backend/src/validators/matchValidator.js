const Joi = require('joi');

const createMatchSchema = Joi.object({
  sportId: Joi.string().uuid().required(),
  venueId: Joi.string().uuid().allow(null),
  title: Joi.string().min(3).max(200).required(),
  description: Joi.string().max(1000).allow('', null),
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required(),
  scheduledAt: Joi.date().iso().greater('now').required(),
  maxPlayers: Joi.number().integer().min(2).max(100).required(),
});

const joinMatchSchema = Joi.object({
  team: Joi.string().valid('TEAM_A', 'TEAM_B', 'NONE').default('NONE'),
});

module.exports = { createMatchSchema, joinMatchSchema };
