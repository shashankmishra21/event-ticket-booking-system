import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();


async function main() {
  console.log('Seeding database...');

  const adminPassword = await bcrypt.hash('Admin@123', 10);
  const userPassword = await bcrypt.hash('User@123', 10);

  // 1. Seed Default admin n regular User
  const admin = await prisma.user.upsert({
    where: { email: 'admin@eventhub.com' },
    update: {},
    create: {
      name: 'System Admin',
      email: 'admin@eventhub.com',
      password: adminPassword,
      role: Role.ADMIN,
    },
  });

  const user = await prisma.user.upsert({
    where: { email: 'user@eventhub.com' },
    update: {},
    create: {
      name: 'Demo User',
      email: 'user@eventhub.com',
      password: userPassword,
      role: Role.USER,
    },
  });

  // 2. Seed 5 Upcoming sample events
  const daysFromNow = (days: number) =>
    new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  const sampleEvents = [
    {
      eventCode: 'CON-2026-01',
      name: 'Arijit Singh Live in Concert',
      venue: 'Mahalaxmi Lawns, Pune',
      category: 'Concert',
      dateTime: daysFromNow(7),
      ticketPrice: 2499,
      seatsAvailable: 120,
    },
    {
      eventCode: 'CONF-2026-02',
      name: 'React & TypeScript Architecture Summit',
      venue: 'JW Marriott Convention Center, Pune',
      category: 'Conference',
      dateTime: daysFromNow(14),
      ticketPrice: 1499,
      seatsAvailable: 80,
    },
    {
      eventCode: 'SPT-2026-03',
      name: 'Pro Kabaddi League: Puneri Paltan vs U Mumba',
      venue: 'Shree Shiv Chhatrapati Sports Complex, Balewadi',
      category: 'Sports',
      dateTime: daysFromNow(21),
      ticketPrice: 799,
      seatsAvailable: 200,
    },
    {
      eventCode: 'THT-2026-04',
      name: 'The Comedy Collective: Standup Gala',
      venue: 'Balgandharva Rangmandir, Pune',
      category: 'Theatre',
      dateTime: daysFromNow(28),
      ticketPrice: 599,
      seatsAvailable: 60,
    },
    {
      eventCode: 'CON-2026-05',
      name: 'Sunburn Arena Electronic Night',
      venue: 'Royal Western India Turf Club, Pune',
      category: 'Concert',
      dateTime: daysFromNow(35),
      ticketPrice: 3200,
      seatsAvailable: 5, // Low seat count to easily test "Almost Sold Out" & "Sold Out" UI states
    },
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }

  console.log('Seed completed successfully:');
  console.log(`  Admin: ${admin.email} / Admin@123`);
  console.log(`  User:  ${user.email} / User@123`);
  console.log(`  Events: ${sampleEvents.length} upcoming events seeded.`);
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {

    await prisma.$disconnect();
  });

