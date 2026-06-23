import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function createFunnyAdmin() {
  const email = 'chiefbanana@admin.com';
  const password = await bcrypt.hash('topsecret', 10);

  const admin = await prisma.adminUser.upsert({
    where: { email },
    update: {},
    create: {
      email,
      password,
    }
  });

  console.log('Admin user created:', admin.email);
}

createFunnyAdmin();
