import { PrismaClient } from '@prisma/client';

export default async function globalSetup() {
  const prisma = new PrismaClient();
  const maxRetries = 6;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      await prisma.$disconnect();
      return;
    } catch (err) {
      if (attempt === maxRetries) {
        await prisma.$disconnect();
        throw err;
      }
      console.log(`Neon DB waking up (attempt ${attempt}/${maxRetries})...`);
      await new Promise((res) => setTimeout(res, 2000));
    }
  }
}