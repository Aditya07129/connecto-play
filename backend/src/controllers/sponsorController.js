const sponsorService = require('../services/sponsorService');

const createSponsorProfile = async (req, res, next) => {
  try {
    const result = await sponsorService.createSponsorProfile(req.user.id, req.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

const browsePlayers = async (req, res, next) => {
  try {
    const result = await sponsorService.browsePlayers(req.query);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const requestSponsorship = async (req, res, next) => {
  try {
    const result = await sponsorService.requestSponsorship(
      req.user.id,
      req.body.sponsorId,
      req.body.message
    );
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

const getSponsorRequests = async (req, res, next) => {
  try {
    const result = await sponsorService.getSponsorRequests(req.user.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const getPlayerRequests = async (req, res, next) => {
  try {
    const result = await sponsorService.getPlayerRequests(req.user.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const updateRequestStatus = async (req, res, next) => {
  try {
    const result = await sponsorService.updateRequestStatus(
      req.params.id,
      req.user.id,
      req.body.status
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const listSponsors = async (req, res, next) => {
  try {
    const result = await sponsorService.listSponsors();
    res.json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = { createSponsorProfile, browsePlayers, requestSponsorship, getSponsorRequests, getPlayerRequests, updateRequestStatus, listSponsors };
