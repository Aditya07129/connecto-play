const prisma = require('../config/database');
const { AppError } = require('../middleware/errorHandler');

class ChatService {
  async getUserChats(userId) {
    // Get all chats the user is a member of + community chats
    const memberChats = await prisma.chatMember.findMany({
      where: { userId },
      include: {
        chat: {
          include: {
            messages: {
              take: 1,
              orderBy: { createdAt: 'desc' },
              include: { sender: { include: { profile: true } } },
            },
            _count: { select: { members: true } },
          },
        },
      },
    });

    // Also include community chats user might not be a member of yet
    const communityChats = await prisma.chat.findMany({
      where: { type: 'SPORT_COMMUNITY' },
      include: {
        messages: {
          take: 1,
          orderBy: { createdAt: 'desc' },
          include: { sender: { include: { profile: true } } },
        },
        _count: { select: { members: true } },
        sport: true,
      },
    });

    const memberChatIds = new Set(memberChats.map((mc) => mc.chat.id));
    const allChats = [
      ...memberChats.map((mc) => mc.chat),
      ...communityChats.filter((cc) => !memberChatIds.has(cc.id)),
    ];

    return allChats;
  }

  async getChatMessages(chatId, userId, { page = 1, limit = 50 }) {
    // Verify access
    const chat = await prisma.chat.findUnique({ where: { id: chatId } });
    if (!chat) throw new AppError(404, 'Chat not found');

    // Auto-join community chats
    if (chat.type === 'SPORT_COMMUNITY') {
      await prisma.chatMember.upsert({
        where: { chatId_userId: { chatId, userId } },
        update: {},
        create: { chatId, userId },
      });
    }

    const [messages, total] = await prisma.$transaction([
      prisma.message.findMany({
        where: { chatId },
        include: { sender: { include: { profile: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.message.count({ where: { chatId } }),
    ]);

    return { messages: messages.reverse(), total, page };
  }

  async sendMessage(chatId, senderId, content) {
    const chat = await prisma.chat.findUnique({ where: { id: chatId } });
    if (!chat) throw new AppError(404, 'Chat not found');

    // Auto-join
    await prisma.chatMember.upsert({
      where: { chatId_userId: { chatId, userId: senderId } },
      update: {},
      create: { chatId, userId: senderId },
    });

    const message = await prisma.message.create({
      data: { chatId, senderId, content },
      include: { sender: { include: { profile: true } } },
    });

    return message;
  }

  async createDirectChat(userId1, userId2) {
    // Check existing direct chat
    const existing = await prisma.chat.findFirst({
      where: {
        type: 'DIRECT',
        AND: [
          { members: { some: { userId: userId1 } } },
          { members: { some: { userId: userId2 } } },
        ],
      },
    });

    if (existing) return existing;

    const user2 = await prisma.user.findUnique({
      where: { id: userId2 },
      include: { profile: true },
    });

    const chat = await prisma.chat.create({
      data: {
        type: 'DIRECT',
        name: `Chat with ${user2?.profile?.displayName || 'User'}`,
        members: {
          create: [{ userId: userId1 }, { userId: userId2 }],
        },
      },
    });

    return chat;
  }
}

module.exports = new ChatService();
