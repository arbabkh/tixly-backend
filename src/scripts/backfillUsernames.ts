import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function run() {
  const users = await prisma.user.findMany({ where: { username: null } });

  for (const user of users) {
    let username = '';
    let exists = true;

    // Generate a unique random username
    while (exists) {
      username = `user${Math.floor(100000 + Math.random() * 900000)}`;
      exists = (await prisma.user.findUnique({ where: { username } })) !== null;
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { username },
    });

    console.log(`✅ Set username for ${user.email} → ${username}`);
  }

  process.exit();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});