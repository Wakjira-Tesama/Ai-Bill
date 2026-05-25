import { PrismaClient } from '@prisma/client';
import { normalizeTelebirrPhone } from '@telebirr/utils';

const phone = normalizeTelebirrPhone(process.argv[2] || '0987269592');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.update({
    where: { email: 'demo@telebirr-bills.et' },
    data: {
      telebirrPhone: phone,
      telebirrAccountId: phone.replace('+', ''),
      phone: phone,
    },
  });
  console.log('Linked Telebirr for', user.email, '->', user.telebirrPhone);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
