import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import prompts from 'prompts';

const prisma = new PrismaClient();

async function createAdmin() {
  try {
    const response = await prompts([
      {
        type: 'text',
        name: 'email',
        message: 'Enter the admin\'s email address:',
        validate: (value) => /^\S+@\S+\.\S+$/.test(value) ? true : 'Please enter a valid email address'
      },
      {
        type: 'password',
        name: 'password',
        message: 'Enter a password for the admin account (min. 8 characters):',
        validate: (value) => value.length >= 8 ? true : 'Password must be at least 8 characters long'
      }
    ]);

    if (!response.email || !response.password) {
      console.log('Admin creation cancelled.');
      return;
    }

    const { email, password } = response;

    const existingUser = await prisma.adminUser.findUnique({
      where: { email },
    });

    if (existingUser) {
      console.error(`Error: A user with the email "${email}" already exists.`);
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.adminUser.create({
      data: {
        email,
        password: hashedPassword,
      },
    });

    console.log(`✅ Admin user "${email}" created successfully.`);

  } catch (error) {
    console.error('❌ Failed to create admin user:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

createAdmin();