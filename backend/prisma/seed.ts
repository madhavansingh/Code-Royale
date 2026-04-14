import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Clearing old Match and User databases for deterministic seeding...');
  await prisma.submission.deleteMany();
  await prisma.match.deleteMany();
  await prisma.user.deleteMany();

  console.log('Seeding Mock Problem Base...');
  // Since Problems are statically managed in problems.ts for the MVP, we just focus on Users.

  console.log('Creating Root Test Identifiers (User A & User B)...');
  
  const userA = await prisma.user.create({
    data: {
      id: 'a0000000-0000-0000-0000-000000000001',
      username: 'AlphaTest',
      email: 'alpha@mock.coderoyale.com',
      password_hash: '123456',
      rating: 1500,
    }
  });

  const userB = await prisma.user.create({
    data: {
      id: 'b0000000-0000-0000-0000-000000000002',
      username: 'BetaTest',
      email: 'beta@mock.coderoyale.com',
      password_hash: '123456',
      rating: 1500,
    }
  });

  console.log(`Successfully mapped Player A: ${userA.id} & Player B: ${userB.id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
