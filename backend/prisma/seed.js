require('dotenv/config');
const bcrypt = require('bcryptjs');
const prisma = require('../src/db/prisma');

async function main() {
  const passwordHash = await bcrypt.hash('password123', 10);

  const organization = await prisma.organization.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      name: 'Demo Organization',
    },
  });

  await prisma.user.upsert({
    where: { email: 'demo@example.com' },
    update: {},
    create: {
      name: 'Demo User',
      email: 'demo@example.com',
      passwordHash,
      organizationId: organization.id,
    },
  });

  console.log('Seeded demo organization and user (demo@example.com / password123)');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
