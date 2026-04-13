import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const achievements = [
  {
    code: 'first_game',
    name: 'First Steps',
    description: 'Play your first game',
    category: 'games',
    xpReward: 50,
    criteria: { totalGames: 1 },
  },
  {
    code: 'first_win',
    name: 'First Victory',
    description: 'Win your first game',
    category: 'games',
    xpReward: 100,
    criteria: { totalWins: 1 },
  },
  {
    code: 'centurion',
    name: 'Centurion',
    description: 'Play 100 games',
    category: 'games',
    xpReward: 500,
    criteria: { totalGames: 100 },
  },
  {
    code: 'veteran',
    name: 'Veteran',
    description: 'Play 500 games',
    category: 'games',
    xpReward: 1000,
    criteria: { totalGames: 500 },
  },
  {
    code: 'streak_3',
    name: 'On Fire',
    description: 'Win 3 games in a row',
    category: 'streaks',
    xpReward: 150,
    criteria: { winStreak: 3 },
  },
  {
    code: 'streak_5',
    name: 'Unstoppable',
    description: 'Win 5 games in a row',
    category: 'streaks',
    xpReward: 300,
    criteria: { winStreak: 5 },
  },
  {
    code: 'streak_10',
    name: 'Legendary Streak',
    description: 'Win 10 games in a row',
    category: 'streaks',
    xpReward: 750,
    criteria: { winStreak: 10 },
  },
  {
    code: 'tournament_player',
    name: 'Tournament Player',
    description: 'Join your first tournament',
    category: 'tournaments',
    xpReward: 100,
    criteria: { tournamentsJoined: 1 },
  },
  {
    code: 'tournament_winner',
    name: 'Tournament Champion',
    description: 'Win a tournament',
    category: 'tournaments',
    xpReward: 1000,
    criteria: { tournamentsWon: 1 },
  },
  {
    code: 'property_winner',
    name: 'Property Owner',
    description: 'Win a property in a tournament',
    category: 'tournaments',
    xpReward: 2000,
    criteria: { propertiesWon: 1 },
  },
  {
    code: 'silver_rank',
    name: 'Silver Shield',
    description: 'Reach Silver rank (1200+ ELO)',
    category: 'ranking',
    xpReward: 200,
    criteria: { minRating: 1200 },
  },
  {
    code: 'gold_rank',
    name: 'Gold Crown',
    description: 'Reach Gold rank (1400+ ELO)',
    category: 'ranking',
    xpReward: 400,
    criteria: { minRating: 1400 },
  },
  {
    code: 'platinum_rank',
    name: 'Platinum Star',
    description: 'Reach Platinum rank (1600+ ELO)',
    category: 'ranking',
    xpReward: 600,
    criteria: { minRating: 1600 },
  },
  {
    code: 'diamond_rank',
    name: 'Diamond Legend',
    description: 'Reach Diamond rank (1800+ ELO)',
    category: 'ranking',
    xpReward: 1000,
    criteria: { minRating: 1800 },
  },
  {
    code: 'quick_win',
    name: 'Speed Demon',
    description: 'Win a game in under 2 minutes',
    category: 'special',
    xpReward: 200,
    criteria: { maxDuration: 120 },
  },
  {
    code: 'marathon',
    name: 'Marathon Player',
    description: 'Play a game lasting over 30 minutes',
    category: 'special',
    xpReward: 150,
    criteria: { minDuration: 1800 },
  },
  {
    code: 'comeback_king',
    name: 'Comeback King',
    description: 'Win after being down in material',
    category: 'special',
    xpReward: 300,
    criteria: { comeback: true },
  },
  {
    code: 'social_butterfly',
    name: 'Social Butterfly',
    description: 'Play against 20 different opponents',
    category: 'social',
    xpReward: 250,
    criteria: { uniqueOpponents: 20 },
  },
  {
    code: 'level_10',
    name: 'Rising Star',
    description: 'Reach level 10',
    category: 'progression',
    xpReward: 500,
    criteria: { level: 10 },
  },
  {
    code: 'level_25',
    name: 'Seasoned Player',
    description: 'Reach level 25',
    category: 'progression',
    xpReward: 1000,
    criteria: { level: 25 },
  },
];

async function seedAchievements() {
  console.log('Seeding achievements...');

  for (const achievement of achievements) {
    await prisma.achievement.upsert({
      where: { code: achievement.code },
      update: achievement,
      create: achievement,
    });
  }

  console.log(`Seeded ${achievements.length} achievements`);
}

seedAchievements()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
