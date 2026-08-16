import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('Password123!', 10);

  const user = await prisma.user.upsert({
    where: { email: 'demo@example.com' },
    update: {},
    create: {
      name: 'Demo User',
      email: 'demo@example.com',
      password: passwordHash,
      role: 'USER',
    },
  });

  await prisma.task.createMany({
    data: [
      {
        title: 'Set up project repository',
        description: 'Initialize Git repo and push first commit',
        status: 'COMPLETED',
        priority: 'HIGH',
        ownerId: user.id,
      },
      {
        title: 'Design database schema',
        description: 'Define models for User and Task',
        status: 'COMPLETED',
        priority: 'HIGH',
        ownerId: user.id,
      },
      {
        title: 'Implement authentication',
        description: 'JWT-based login and register endpoints',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        ownerId: user.id,
      },
      {
        title: 'Add pagination to task list',
        description: 'Support page and limit query params',
        status: 'PENDING',
        priority: 'MEDIUM',
        ownerId: user.id,
      },
      {
        title: 'Write README',
        description: 'Document setup and API usage',
        status: 'PENDING',
        priority: 'LOW',
        ownerId: user.id,
      },
    ],
  });

  console.log('Seed completed. Demo user: demo@example.com / Password123!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
