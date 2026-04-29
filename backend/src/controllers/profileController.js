const profileService = require('../services/profileService');

const getProfile = async (req, res, next) => {
  try {
    const result = await profileService.getProfile(req.params.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const result = await profileService.updateProfile(req.user.id, req.body);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const setSports = async (req, res, next) => {
  try {
    const result = await profileService.setSports(req.user.id, req.body.sports);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const getNearbyPlayers = async (req, res, next) => {
  try {
    const { lat, lng, radius, sportId, skillLevel } = req.query;
    if (!lat || !lng) {
      return res.status(400).json({ error: 'lat and lng are required' });
    }
    const result = await profileService.getNearbyPlayers(
      parseFloat(lat), parseFloat(lng),
      parseFloat(radius) || 50,
      sportId || null,
      skillLevel || null
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const getAllSports = async (req, res, next) => {
  try {
    const result = await profileService.getAllSports();
    res.json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = { getProfile, updateProfile, setSports, getNearbyPlayers, getAllSports };
