const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const SPORTS = [
  { name: 'Cricket', icon: '🏏', category: 'TEAM' },
  { name: 'Football', icon: '⚽', category: 'TEAM' },
  { name: 'Basketball', icon: '🏀', category: 'TEAM' },
  { name: 'Badminton', icon: '🏸', category: 'INDIVIDUAL' },
  { name: 'Tennis', icon: '🎾', category: 'INDIVIDUAL' },
  { name: 'Table Tennis', icon: '🏓', category: 'INDIVIDUAL' },
  { name: 'Swimming', icon: '🏊', category: 'INDIVIDUAL' },
  { name: 'Boxing', icon: '🥊', category: 'COMBAT' },
  { name: 'Karate', icon: '🥋', category: 'COMBAT' },
  { name: 'Judo', icon: '🤼', category: 'COMBAT' },
  { name: 'Skating', icon: '⛸️', category: 'INDIVIDUAL' },
  { name: 'Squash', icon: '🎯', category: 'INDIVIDUAL' },
];

async function main() {
  console.log('🌱 Seeding database...');

  // Check if already seeded
  const existingSports = await prisma.sport.count();
  if (existingSports > 0) {
    console.log('✅ Database already seeded, skipping...');
    return;
  }

  // Create sports
  const sports = [];
  for (const s of SPORTS) {
    const sport = await prisma.sport.create({ data: s });
    sports.push(sport);
  }
  console.log(`✅ Created ${sports.length} sports`);

  // Create demo users
  const passwordHash = await bcrypt.hash('password123', 12);

  const player1 = await prisma.user.create({
    data: {
      email: 'player1@playconnect.com',
      passwordHash,
      role: 'PLAYER',
      profile: {
        create: {
          displayName: 'Arjun Mehta',
          bio: 'Cricket and football enthusiast from Mumbai',
          latitude: 19.0760,
          longitude: 72.8777,
          city: 'Mumbai',
          isAvailable: true,
        },
      },
    },
  });

  const player2 = await prisma.user.create({
    data: {
      email: 'player2@playconnect.com',
      passwordHash,
      role: 'PLAYER',
      profile: {
        create: {
          displayName: 'Priya Sharma',
          bio: 'Badminton champion, always looking for a match!',
          latitude: 19.0825,
          longitude: 72.8906,
          city: 'Mumbai',
          isAvailable: true,
        },
      },
    },
  });

  const player3 = await prisma.user.create({
    data: {
      email: 'player3@playconnect.com',
      passwordHash,
      role: 'PLAYER',
      profile: {
        create: {
          displayName: 'Rahul Singh',
          bio: 'Pro basketball player from Delhi',
          latitude: 28.6139,
          longitude: 77.2090,
          city: 'Delhi',
          isAvailable: true,
        },
      },
    },
  });

  console.log('✅ Created 3 demo players');

  // Assign sports to players
  await prisma.userSport.createMany({
    data: [
      { userId: player1.id, sportId: sports[0].id, skillLevel: 'ADVANCED' },  // Cricket
      { userId: player1.id, sportId: sports[1].id, skillLevel: 'INTERMEDIATE' },  // Football
      { userId: player2.id, sportId: sports[3].id, skillLevel: 'PRO' },  // Badminton
      { userId: player2.id, sportId: sports[4].id, skillLevel: 'ADVANCED' },  // Tennis
      { userId: player3.id, sportId: sports[2].id, skillLevel: 'PRO' },  // Basketball
      { userId: player3.id, sportId: sports[1].id, skillLevel: 'ADVANCED' },  // Football
    ],
  });
  console.log('✅ Assigned sports to players');

  // Create venue owner
  const venueOwner = await prisma.user.create({
    data: {
      email: 'venue@playconnect.com',
      passwordHash,
      role: 'VENUE_OWNER',
      profile: {
        create: {
          displayName: 'SportsPlex India',
          bio: 'Premium sports venues across Mumbai',
          latitude: 19.0596,
          longitude: 72.8295,
          city: 'Mumbai',
        },
      },
    },
  });
  console.log('✅ Created venue owner');

  // Create venues
  const venue1 = await prisma.venue.create({
    data: {
      ownerId: venueOwner.id,
      name: 'Mumbai Cricket Ground',
      sportId: sports[0].id,
      latitude: 19.0728,
      longitude: 72.8826,
      address: 'Azad Maidan, Fort, Mumbai, Maharashtra 400001',
      pricePerHour: 2500,
      description: 'Professional cricket ground with floodlights and pavilion',
      isActive: true,
      rating: 4.5,
    },
  });

  const venue2 = await prisma.venue.create({
    data: {
      ownerId: venueOwner.id,
      name: 'Elite Badminton Arena',
      sportId: sports[3].id,
      latitude: 19.0850,
      longitude: 72.8900,
      address: 'Andheri Sports Complex, Mumbai, Maharashtra 400058',
      pricePerHour: 800,
      description: '4 indoor courts with wooden flooring, AC',
      isActive: true,
      rating: 4.8,
    },
  });

  const venue3 = await prisma.venue.create({
    data: {
      ownerId: venueOwner.id,
      name: 'ProCourt Basketball Hub',
      sportId: sports[2].id,
      latitude: 19.1136,
      longitude: 72.8697,
      address: 'Goregaon Sports Club, Mumbai, Maharashtra 400063',
      pricePerHour: 1500,
      description: 'Full-size basketball court, indoor, NBA standard hoops',
      isActive: true,
      rating: 4.3,
    },
  });

  console.log('✅ Created 3 demo venues');

  // Create time slots for tomorrow and day after
  const today = new Date();
  const dates = [
    new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1),
    new Date(today.getFullYear(), today.getMonth(), today.getDate() + 2),
    new Date(today.getFullYear(), today.getMonth(), today.getDate() + 3),
  ];

  const timeSlots = [
    { start: '06:00', end: '07:00' },
    { start: '07:00', end: '08:00' },
    { start: '08:00', end: '09:00' },
    { start: '09:00', end: '10:00' },
    { start: '10:00', end: '11:00' },
    { start: '14:00', end: '15:00' },
    { start: '15:00', end: '16:00' },
    { start: '16:00', end: '17:00' },
    { start: '17:00', end: '18:00' },
    { start: '18:00', end: '19:00' },
    { start: '19:00', end: '20:00' },
    { start: '20:00', end: '21:00' },
  ];

  for (const venue of [venue1, venue2, venue3]) {
    for (const date of dates) {
      for (const slot of timeSlots) {
        await prisma.venueSlot.create({
          data: {
            venueId: venue.id,
            date: date,
            startTime: slot.start,
            endTime: slot.end,
          },
        });
      }
    }
  }
  console.log('✅ Created venue time slots for 3 days');

  // Create sponsor
  const sponsorUser = await prisma.user.create({
    data: {
      email: 'sponsor@playconnect.com',
      passwordHash,
      role: 'SPONSOR',
      profile: {
        create: {
          displayName: 'Nike Sports India',
          bio: 'Sponsoring top athletes in India',
          latitude: 19.0760,
          longitude: 72.8777,
          city: 'Mumbai',
        },
      },
    },
  });

  await prisma.sponsor.create({
    data: {
      userId: sponsorUser.id,
      companyName: 'Nike Sports India',
      budget: 500000,
      interests: ['Cricket', 'Football', 'Basketball'],
      description: 'Looking for talented athletes to represent our brand',
    },
  });
  console.log('✅ Created demo sponsor');

  // Create sport community chats
  for (const sport of sports) {
    await prisma.chat.create({
      data: {
        type: 'SPORT_COMMUNITY',
        sportId: sport.id,
        name: `${sport.name} Community`,
      },
    });
  }
  console.log('✅ Created sport community chats');

  // Create a demo match
  const match = await prisma.match.create({
    data: {
      creatorId: player1.id,
      sportId: sports[0].id,
      venueId: venue1.id,
      title: 'Weekend Cricket Match',
      description: 'Friendly 10-over match, all skill levels welcome!',
      latitude: 19.0728,
      longitude: 72.8826,
      scheduledAt: dates[0],
      maxPlayers: 22,
      status: 'OPEN',
    },
  });

  await prisma.matchParticipant.create({
    data: {
      matchId: match.id,
      userId: player1.id,
      team: 'TEAM_A',
    },
  });

  // Create match chat
  await prisma.chat.create({
    data: {
      type: 'MATCH',
      matchId: match.id,
      name: 'Weekend Cricket Match Chat',
    },
  });

  console.log('✅ Created demo match with chat');
  console.log('🎉 Seeding complete!');
  console.log('\n📋 Demo Accounts:');
  console.log('  Player 1: player1@playconnect.com / password123');
  console.log('  Player 2: player2@playconnect.com / password123');
  console.log('  Player 3: player3@playconnect.com / password123');
  console.log('  Venue Owner: venue@playconnect.com / password123');
  console.log('  Sponsor: sponsor@playconnect.com / password123');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
