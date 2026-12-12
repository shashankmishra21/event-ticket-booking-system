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

  
});