const aiService = require('../services/aiService');

const getPlayerMatch = async (req, res, next) => {
  try {
    const result = await aiService.getPlayerMatches(req.user.id, req.query);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const getMatchSuggestions = async (req, res, next) => {
  try {
    const result = await aiService.getMatchSuggestions(req.user.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const getVenueSuggestions = async (req, res, next) => {
  try {
    const result = await aiService.getVenueSuggestions(req.user.id, req.query);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const getSponsorMatch = async (req, res, next) => {
  try {
    const result = await aiService.getSponsorMatches(req.user.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const getPerformanceAnalytics = async (req, res, next) => {
  try {
    const userId = req.params.userId || req.user.id;
    const result = await aiService.getPerformanceAnalytics(userId);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = { getPlayerMatch, getMatchSuggestions, getVenueSuggestions, getSponsorMatch, getPerformanceAnalytics };
