const express = require('express');
const router = express.Router();
const { getUserChats, getChatMessages, createDirectChat } = require('../controllers/chatController');
const { authenticate } = require('../middleware/auth');

router.get('/', authenticate, getUserChats);
router.get('/:id/messages', authenticate, getChatMessages);
router.post('/direct', authenticate, createDirectChat);

module.exports = router;
