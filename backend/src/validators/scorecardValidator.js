const Joi = require('joi');

const updateScoreSchema = Joi.object({
  scoreData: Joi.object().required(),
  version: Joi.number().integer().min(0).required(),
});

module.exports = { updateScoreSchema };
