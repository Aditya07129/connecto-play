const chatService = require('../services/chatService');

const getUserChats = async (req, res, next) => {
  try {
    const result = await chatService.getUserChats(req.user.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const getChatMessages = async (req, res, next) => {
  try {
    const result = await chatService.getChatMessages(req.params.id, req.user.id, req.query);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const createDirectChat = async (req, res, next) => {
  try {
    const result = await chatService.createDirectChat(req.user.id, req.body.userId);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = { getUserChats, getChatMessages, createDirectChat };
