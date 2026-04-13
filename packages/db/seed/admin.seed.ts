import { PrismaClient } from '@prisma/client';
import { createHash } from 'crypto';

// Simple hash for seed data - bcrypt will be used in production via NestJS
function hashPassword(password: string): string {
  return createHash('sha256').update(password).digest('hex');
}

export async function seedAdmin(prisma: PrismaClient) {
  await prisma.adminUser.upsert({
    where: { email: 'admin@skillwin.in' },
    update: {},
    create: {
      name: 'Super Admin',
      email: 'admin@skillwin.in',
      passwordHash: hashPassword('admin123'),
      phone: '9999999999',
      role: 'super_admin',
      permissions: JSON.parse('["manage_users","verify_kyc","manage_tournaments","manage_properties","view_analytics","manage_fraud","manage_finance"]'),
    },
  });
  console.log('Seeded super admin (admin@skillwin.in / admin123)');
}
