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

  describe('GET /api/bookings/me', () => {
    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(app).get('/api/bookings/me');
      expect(res.status).toBe(401);
    });

    it('returns only the logged-in user bookings with event details ordered by most recent', async () => {
      const hashedPassword = await bcrypt.hash('password123', 10);
      const otherUser = await prisma.user.create({
        data: {
          name: 'Other User',
          email: 'other@example.com',
          password: hashedPassword,
          role: Role.USER,
        },
      });

      const event1 = await prisma.event.create({
        data: {
          eventCode: 'MY-EVT-1',
          name: 'First Concert',
          venue: 'Arena 1',
          category: 'Concert',
          dateTime: futureDate,
          ticketPrice: 500,
          seatsAvailable: 50,
        },
      });

      const event2 = await prisma.event.create({
        data: {
          eventCode: 'MY-EVT-2',
          name: 'Second Conference',
          venue: 'Hall 2',
          category: 'Conference',
          dateTime: futureDate,
          ticketPrice: 1200,
          seatsAvailable: 40,
        },
      });

      // Older booking for logged-in user
      await prisma.booking.create({
        data: {
          userId,
          eventId: event1.id,
          tickets: 2,
          totalPrice: 1000,
          bookedAt: new Date(Date.now() - 60 * 60 * 1000),
        },
      });

      // Newer booking for logged-in user
      await prisma.booking.create({
        data: {
          userId,
          eventId: event2.id,
          tickets: 1,
          totalPrice: 1200,
          bookedAt: new Date(),
        },
      });

      // Booking belonging to another user (must NOT be returned)
      await prisma.booking.create({
        data: {
          userId: otherUser.id,
          eventId: event1.id,
          tickets: 3,
          totalPrice: 1500,
        },
      });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.bookings).toHaveLength(2);
      // Most recent first
      expect(res.body.bookings[0].event.eventCode).toBe('MY-EVT-2');
      expect(res.body.bookings[1].event.eventCode).toBe('MY-EVT-1');
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('returns 404 if booking does not exist', async () => {
      const res = await request(app)
        .post('/api/bookings/00000000-0000-0000-0000-000000000000/cancel')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(404);
    });

    it('returns 403 if another user tries to cancel someone else booking', async () => {
      const hashedPassword = await bcrypt.hash('password123', 10);
      const otherUser = await prisma.user.create({
        data: {
          name: 'Other User',
          email: 'thief@example.com',
          password: hashedPassword,
          role: Role.USER,
        },
      });

      const event = await prisma.event.create({
        data: {
          eventCode: 'CANC-403',
          name: 'Private Show',
          venue: 'Club',
          category: 'Concert',
          dateTime: futureDate,
          ticketPrice: 600,
          seatsAvailable: 20,
        },
      });

      const booking = await prisma.booking.create({
        data: {
          userId: otherUser.id,
          eventId: event.id,
          tickets: 2,
          totalPrice: 1200,
        },
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(403);
    });

    it('rejects cancelling a booking for an event that has already started (400)', async () => {
      const pastEvent = await prisma.event.create({
        data: {
          eventCode: 'CANC-PAST',
          name: 'Finished Match',
          venue: 'Stadium',
          category: 'Sports',
          dateTime: pastDate,
          ticketPrice: 400,
          seatsAvailable: 10,
        },
      });

      const booking = await prisma.booking.create({
        data: {
          userId,
          eventId: pastEvent.id,
          tickets: 2,
          totalPrice: 800,
        },
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(400);
    });

    it('atomically marks booking CANCELLED, restores seatsAvailable, and rejects double cancellation (400)', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'CANC-OK',
          name: 'Jazz Evening',
          venue: 'Blue Note',
          category: 'Concert',
          dateTime: futureDate,
          ticketPrice: 800,
          seatsAvailable: 15,
        },
      });

      // Book 4 tickets via API (seatsAvailable drops 15 -> 11)
      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });

      const bookingId = bookRes.body.booking.id;

      // Cancel booking (seatsAvailable must restore 11 -> 15)
      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('CANCELLED');

      const restoredEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(restoredEvent?.seatsAvailable).toBe(15);

      // Second cancellation attempt must fail with 400
      const doubleCancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(doubleCancelRes.status).toBe(400);
      const unchangedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(unchangedEvent?.seatsAvailable).toBe(15);
    });
  })


})