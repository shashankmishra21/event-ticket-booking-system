import request from 'supertest';
import app from '../../src/app';
import prisma from '../../src/config/prisma';

describe('POST /api/auth/register (Integration)', () => {
  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('registers a new user and returns 201 without password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Smith',
      email: 'alice@example.com',
      password: 'strongPassword123',
    });

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      name: 'Alice Smith',
      email: 'alice@example.com',
      role: 'USER',
    });
    expect(res.body.user.id).toBeDefined();
    expect(res.body.user.password).toBeUndefined();
  });

  it('returns 409 when registering with a duplicate email', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice Smith',
      email: 'alice@example.com',
      password: 'strongPassword123',
    });

    const duplicateRes = await request(app).post('/api/auth/register').send({
      name: 'Alice Clone',
      email: 'alice@example.com',
      password: 'anotherPassword123',
    });

    expect(duplicateRes.status).toBe(409);
    expect(duplicateRes.body.message).toBe('Email already registered');
  });
});