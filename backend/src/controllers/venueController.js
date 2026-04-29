const venueService = require('../services/venueService');

const createVenue = async (req, res, next) => {
  try {
    const result = await venueService.createVenue(req.user.id, req.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

const getVenue = async (req, res, next) => {
  try {
    const result = await venueService.getVenue(req.params.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const listVenues = async (req, res, next) => {
  try {
    const result = await venueService.listVenues(req.query);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const getNearbyVenues = async (req, res, next) => {
  try {
    const { lat, lng, radius, sportId } = req.query;
    if (!lat || !lng) {
      return res.status(400).json({ error: 'lat and lng are required' });
    }
    const result = await venueService.getNearbyVenues(
      parseFloat(lat), parseFloat(lng),
      parseFloat(radius) || 50,
      sportId || null
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const getVenueSlots = async (req, res, next) => {
  try {
    const result = await venueService.getVenueSlots(req.params.id, req.query.date);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const createSlots = async (req, res, next) => {
  try {
    const result = await venueService.createSlots(req.params.id, req.user.id, req.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

const getOwnerVenues = async (req, res, next) => {
  try {
    const result = await venueService.getOwnerVenues(req.user.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const updateVenue = async (req, res, next) => {
  try {
    const result = await venueService.updateVenue(req.params.id, req.user.id, req.body);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = { createVenue, getVenue, listVenues, getNearbyVenues, getVenueSlots, createSlots, getOwnerVenues, updateVenue };
