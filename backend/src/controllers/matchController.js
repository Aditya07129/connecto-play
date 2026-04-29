const matchService = require('../services/matchService');

const createMatch = async (req, res, next) => {
  try {
    const result = await matchService.createMatch(req.user.id, req.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

const getMatch = async (req, res, next) => {
  try {
    const result = await matchService.getMatch(req.params.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const listMatches = async (req, res, next) => {
  try {
    const result = await matchService.listMatches(req.query);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const getNearbyMatches = async (req, res, next) => {
  try {
    const { lat, lng, radius, sportId } = req.query;
    if (!lat || !lng) {
      return res.status(400).json({ error: 'lat and lng are required' });
    }
    const result = await matchService.getNearbyMatches(
      parseFloat(lat), parseFloat(lng),
      parseFloat(radius) || 50,
      sportId || null
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const joinMatch = async (req, res, next) => {
  try {
    const result = await matchService.joinMatch(req.params.id, req.user.id, req.body.team);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const leaveMatch = async (req, res, next) => {
  try {
    const result = await matchService.leaveMatch(req.params.id, req.user.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    const result = await matchService.updateMatchStatus(req.params.id, req.user.id, req.body.status);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = { createMatch, getMatch, listMatches, getNearbyMatches, joinMatch, leaveMatch, updateStatus };
