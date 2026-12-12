import request from 'supertest';
import app from '../../src/app';
import prisma from '../../src/config/prisma';


describe('Auth API (Integration)', () => {
  beforeAll(async () => {
    await prisma.$connect();
  });


  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    beforeEach(async () => {
      await prisma.booking.deleteMany();
      await prisma.event.deleteMany();
      await prisma.user.deleteMany();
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

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await prisma.booking.deleteMany();
      await prisma.event.deleteMany();
      await prisma.user.deleteMany();

      await request(app).post('/api/auth/register').send({
        name: 'Alice Smith',
        email: 'alice@example.com',
        password: 'strongPassword123',
      });
    });

    it('logs in an existing user and returns 200 with a JWT token', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'strongPassword123',
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.user).toMatchObject({
        name: 'Alice Smith',
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(res.body.user.password).toBeUndefined();
    });
    

    it('returns 401 for wrong password', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'wrongPassword',
      });

      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Invalid email or password');
    });
  });
});