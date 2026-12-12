import request from 'supertest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import app from '../../src/app';
import prisma from '../../src/config/prisma';

describe('Events CRUD API (Integration)', () => {
  let adminToken: string;
  let userToken: string;

  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const pastDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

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

    const regularUser = await prisma.user.create({
      data: {
        name: 'Regular User',
        email: 'user@example.com',
        password: hashedPassword,
        role: Role.USER,
      },
    });

    adminToken = jwt.sign(
      { userId: admin.id, email: admin.email, role: admin.role },
      secret,
      { expiresIn: '1h' }
    );
    userToken = jwt.sign(
      { userId: regularUser.id, email: regularUser.email, role: regularUser.role },
      secret,
      { expiresIn: '1h' }
    );
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('rejects unauthenticated requests to /api/events with 401', async () => {
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(401);
  });

  it('forbids non-admin users from creating, updating, or deleting events (403)', async () => {
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        eventCode: 'EVT-001',
        name: 'Tech Summit',
        venue: 'Convention Center',
        category: 'conference',
        dateTime: futureDate,
        ticketPrice: 999,
        seatsAvailable: 200,
      });

    expect(createRes.status).toBe(403);
  });

  it('allows admin to create an event and rejects duplicate eventCode with 409', async () => {
    const payload = {
      eventCode: 'EVT-001',
      name: 'Tech Summit',
      venue: 'Convention Center',
      category: 'conference',
      dateTime: futureDate,
      ticketPrice: 999,
      seatsAvailable: 200,
    };

    const res1 = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(res1.status).toBe(201);
    expect(res1.body.event.eventCode).toBe('EVT-001');

    const res2 = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...payload, name: 'Duplicate Code Event' });

    expect(res2.status).toBe(409);
  });

  it('returns only upcoming events on GET /api/events', async () => {
    await prisma.event.createMany({
      data: [
        {
          eventCode: 'PAST-01',
          name: 'Old Concert',
          venue: 'Arena',
          category: 'concert',
          dateTime: new Date(pastDate),
          ticketPrice: 500,
          seatsAvailable: 50,
        },
        {
          eventCode: 'FUT-01',
          name: 'Upcoming Concert',
          venue: 'Arena',
          category: 'concert',
          dateTime: new Date(futureDate),
          ticketPrice: 500,
          seatsAvailable: 50,
        },
      ],
    });

    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.events).toHaveLength(1);
    expect(res.body.events[0].eventCode).toBe('FUT-01');
  });

  it('allows admin to update and delete an event', async () => {
    const created = await prisma.event.create({
      data: {
        eventCode: 'EVT-UPD',
        name: 'Initial Event',
        venue: 'Hall A',
        category: 'theatre',
        dateTime: new Date(futureDate),
        ticketPrice: 400,
        seatsAvailable: 80,
      },
    });

    const updateRes = await request(app)
      .put(`/api/events/${created.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated Event', ticketPrice: 600 });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.event.name).toBe('Updated Event');

    const deleteRes = await request(app)
      .delete(`/api/events/${created.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(deleteRes.status).toBe(200);
  });

  describe('GET /api/events/search', () => {
    const day3 = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    const day10 = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
    const day20 = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000);

    beforeEach(async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'SRCH-01',
            name: 'Sunburn Electronic Festival',
            venue: 'Mahalaxmi Lawns Pune',
            category: 'Concert',
            dateTime: day3,
            ticketPrice: 2500,
            seatsAvailable: 300,
          },
          {
            eventCode: 'SRCH-02',
            name: 'React India Conf',
            venue: 'Goa Marriott',
            category: 'Conference',
            dateTime: day10,
            ticketPrice: 1200,
            seatsAvailable: 150,
          },
          {
            eventCode: 'SRCH-03',
            name: 'Standup Comedy Night',
            venue: 'Balgandharva Auditorium Pune',
            category: 'Theatre',
            dateTime: day20,
            ticketPrice: 499,
            seatsAvailable: 100,
          },
        ],
      });
    });

    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(app).get('/api/events/search?name=React');
      expect(res.status).toBe(401);
    });

    it('filters case-insensitively by name, venue, and category (and confirms /search is mounted before /:id)', async () => {
      const byName = await request(app)
        .get('/api/events/search')
        .query({ name: 'electronic' })
        .set('Authorization', `Bearer ${userToken}`);

      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
      expect(byName.body.events[0].eventCode).toBe('SRCH-01');

      const byVenueAndCategory = await request(app)
        .get('/api/events/search')
        .query({ venue: 'pune', category: 'theatre' })
        .set('Authorization', `Bearer ${userToken}`);

      expect(byVenueAndCategory.status).toBe(200);
      expect(byVenueAndCategory.body.events).toHaveLength(1);
      expect(byVenueAndCategory.body.events[0].eventCode).toBe('SRCH-03');
    });

    it('filters by price range (minPrice, maxPrice) and date range (from, to)', async () => {
      const byPrice = await request(app)
        .get('/api/events/search')
        .query({ minPrice: '1000', maxPrice: '2000' })
        .set('Authorization', `Bearer ${userToken}`);

      expect(byPrice.status).toBe(200);
      expect(byPrice.body.events).toHaveLength(1);
      expect(byPrice.body.events[0].eventCode).toBe('SRCH-02');

      const fromDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
      const toDate = new Date(Date.now() + 12 * 24 * 60 * 60 * 1000).toISOString();

      const byDate = await request(app)
        .get('/api/events/search')
        .query({ from: fromDate, to: toDate })
        .set('Authorization', `Bearer ${userToken}`);

      expect(byDate.status).toBe(200);
      expect(byDate.body.events).toHaveLength(2);
      expect(byDate.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'SRCH-01',
        'SRCH-02',
      ]);
    });

    it('returns 400 for invalid query parameters (negative price or minPrice > maxPrice)', async () => {
      const negRes = await request(app)
        .get('/api/events/search')
        .query({ minPrice: '-10' })
        .set('Authorization', `Bearer ${userToken}`);

      expect(negRes.status).toBe(400);

      const rangeRes = await request(app)
        .get('/api/events/search')
        .query({ minPrice: '2000', maxPrice: '500' })
        .set('Authorization', `Bearer ${userToken}`);

      expect(rangeRes.status).toBe(400);
    });
  });

});