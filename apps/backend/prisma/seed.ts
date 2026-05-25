import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('Admin123!', 12);

  await prisma.user.upsert({
    where: { email: 'admin@telebirr-bills.et' },
    update: {},
    create: {
      email: 'admin@telebirr-bills.et',
      passwordHash,
      firstName: 'System',
      lastName: 'Admin',
      role: UserRole.ADMIN,
      emailVerified: true,
      phoneVerified: true,
      phone: '+251911000000',
    },
  });

  const userHash = await bcrypt.hash('User123!', 12);
  const user = await prisma.user.upsert({
    where: { email: 'demo@telebirr-bills.et' },
    update: {},
    create: {
      email: 'demo@telebirr-bills.et',
      passwordHash: userHash,
      firstName: 'Demo',
      lastName: 'User',
      emailVerified: true,
      phone: '+251922000000',
      telebirrAccountId: 'DEMO-TB-001',
    },
  });

  await prisma.bill.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      userId: user.id,
      name: 'EEU Electricity',
      category: 'ELECTRICITY',
      serviceProvider: 'Ethiopian Electric Utility',
      accountNumber: 'EEU-123456',
      amount: 1200,
      dueDate: new Date(),
      nextDueDate: new Date(),
      frequency: 'MONTHLY',
      autoPayEnabled: true,
      reminderDays: 3,
    },
  });

  console.log('Seed completed: admin@telebirr-bills.et / Admin123!');
  console.log('Demo user: demo@telebirr-bills.et / User123!');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
