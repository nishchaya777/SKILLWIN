import { PrismaClient } from '@prisma/client';
import { seedBlockedStates } from './blocked-states.seed';
import { seedAdmin } from './admin.seed';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');
  await seedBlockedStates(prisma);
  await seedAdmin(prisma);
  console.log('Seeding complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
