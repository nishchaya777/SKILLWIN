import { PrismaClient } from '@prisma/client';

export async function seedBlockedStates(prisma: PrismaClient) {
  const states = [
    { stateName: 'Telangana', stateCode: 'TG', reason: 'Telangana Gaming Act 2017', blockedSince: new Date('2017-01-01') },
    { stateName: 'Andhra Pradesh', stateCode: 'AP', reason: 'AP Gaming Amendment 2020', blockedSince: new Date('2020-09-01') },
    { stateName: 'Assam', stateCode: 'AS', reason: 'Assam Game and Betting Act', blockedSince: new Date('2020-01-01') },
    { stateName: 'Tamil Nadu', stateCode: 'TN', reason: 'TN Online Gaming Regulation Act 2025', blockedSince: new Date('2025-01-01') },
    { stateName: 'Meghalaya', stateCode: 'ML', reason: 'Meghalaya Regulation of Gaming Act 2021', blockedSince: new Date('2021-01-01') },
    { stateName: 'Nagaland', stateCode: 'NL', reason: 'Nagaland Online Games of Skill Act 2016', blockedSince: new Date('2016-01-01') },
  ];

  for (const state of states) {
    await prisma.blockedState.upsert({
      where: { stateCode: state.stateCode },
      update: {},
      create: state,
    });
  }
  console.log(`Seeded ${states.length} blocked states`);
}
