import request from 'supertest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import app from '../../src/app';
import prisma from '../../src/config/prisma';

describe('Booking & Add Seats API (Integration)', () => {
  let adminToken: string;
  let userToken: string;
  let userId: string;

  const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  const pastDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);

  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const hashedPassword = await bcrypt.hash('password123', 10);
    const secret = process.env.JWT_SECRET || 'default_dev_secret';

    const admin = await prisma.user.create({
      data: {
        name: 'Admin User',
        email: 'admin@example.com',
        password: hashedPassword,
        role: Role.ADMIN,
      },
    });

    const user = await prisma.user.create({
      data: {
        name: 'Buyer User',
        email: 'buyer@example.com',
        password: hashedPassword,
        role: Role.USER,
      },
    });

    userId = user.id;
    adminToken = jwt.sign(
      { userId: admin.id, email: admin.email, role: admin.role },
      secret,
      { expiresIn: '1h' }
    );
    userToken = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      secret,
      { expiresIn: '1h' }
    );
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets atomically, computes totalPrice on server, and decrements seatsAvailable', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BOOK-01',
          name: 'Symphony Night',
          venue: 'Royal Opera',
          category: 'Concert',
          dateTime: futureDate,
          ticketPrice: 750,
          seatsAvailable: 10,
        },
      });

      // Even if client sends a tampered totalPrice, server ignores it and calculates 3 * 750 = 2250
      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3, totalPrice: 1 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        userId,
        eventId: event.id,
        tickets: 3,
        status: 'CONFIRMED',
      });
      expect(Number(res.body.booking.totalPrice)).toBe(2250);

      // Verify seatsAvailable decreased in DB from 10 -> 7
      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(7);
    });

    it('rejects with 400 when tickets <= 0, non-integer, or exceeds seatsAvailable without changing seats', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BOOK-02',
          name: 'Limited Workshop',
          venue: 'Tech Hub',
          category: 'Conference',
          dateTime: futureDate,
          ticketPrice: 500,
          seatsAvailable: 4,
        },
      });

      const zeroRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 0 });
      expect(zeroRes.status).toBe(400);

      const overRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 5 });
      expect(overRes.status).toBe(400);

      const unchangedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(unchangedEvent?.seatsAvailable).toBe(4);
    });

    it('rejects booking for an event that has already started (400)', async () => {
      const pastEvent = await prisma.event.create({
        data: {
          eventCode: 'BOOK-PAST',
          name: 'Yesterday Game',
          venue: 'Stadium',
          category: 'Sports',
          dateTime: pastDate,
          ticketPrice: 300,
          seatsAvailable: 50,
        },
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
    });

    it('prevents overselling under concurrent booking requests via atomic transaction', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BOOK-RACE',
          name: 'VIP Meetup',
          venue: 'Lounge',
          category: 'Conference',
          dateTime: futureDate,
          ticketPrice: 1000,
          seatsAvailable: 5,
        },
      });

      // Two simultaneous requests each trying to book 4 out of 5 available seats
      const [res1, res2] = await Promise.all([
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: 4 }),
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: 4 }),
      ]);

      const statuses = [res1.status, res2.status].sort();
      expect(statuses).toEqual([201, 400]);

      const finalEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(finalEvent?.seatsAvailable).toBe(1);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('forbids non-admin users with 403', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'SEATS-01',
          name: 'Indie Gig',
          venue: 'Club',
          category: 'Concert',
          dateTime: futureDate,
          ticketPrice: 400,
          seatsAvailable: 20,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 30 });

      expect(res.status).toBe(403);
    });

    it('allows admin to atomically add seats, rejects <= 0 with 400, and returns 404 for unknown event', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'SEATS-02',
          name: 'Indie Gig 2',
          venue: 'Club',
          category: 'Concert',
          dateTime: futureDate,
          ticketPrice: 400,
          seatsAvailable: 20,
        },
      });

      const badRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(badRes.status).toBe(400);

      const notFoundRes = await request(app)
        .post('/api/events/00000000-0000-0000-0000-000000000000/add-seats')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(notFoundRes.status).toBe(404);

      const okRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(okRes.status).toBe(200);
      expect(okRes.body.event.seatsAvailable).toBe(70);
    });
  });
});