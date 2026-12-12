import { AuthService } from '../../src/services/auth.service';
import { IUserRepository } from '../../src/interfaces/IUserRepository';
import { AppError } from '../../src/utils/AppError';
import { Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

describe('AuthService - register', () => {
  let userRepo: jest.Mocked<IUserRepository>;
  let authService: AuthService;

  beforeEach(() => {
    userRepo = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
    };
    authService = new AuthService(userRepo);
  });

  it('throws 400 if name, email, or password is missing or password < 6 chars', async () => {
    await expect(
      authService.register({ name: '', email: 'test@example.com', password: 'password123' })
    ).rejects.toThrow(AppError);

    await expect(
      authService.register({ name: 'John', email: 'test@example.com', password: '123' })
    ).rejects.toThrow(AppError);

    expect(userRepo.create).not.toHaveBeenCalled();
  });

  it('throws 409 if a user with the email already exists', async () => {
    userRepo.findByEmail.mockResolvedValue({
      id: 'user-1',
      name: 'Existing User',
      email: 'john@example.com',
      password: 'hashed_password',
      role: Role.USER,
      createdAt: new Date(),
    });

    await expect(
      authService.register({
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123',
      })
    ).rejects.toMatchObject({
      message: 'Email already registered',
      statusCode: 409,
    });

    expect(userRepo.create).not.toHaveBeenCalled();
  });

  it('hashes the password and creates a new user without returning the password', async () => {
    userRepo.findByEmail.mockResolvedValue(null);
    userRepo.create.mockImplementation(async (data) => ({
      id: 'user-123',
      name: data.name,
      email: data.email,
      password: data.password,
      role: Role.USER,
      createdAt: new Date(),
    }));

    const result = await authService.register({
      name: 'John Doe',
      email: 'john@example.com',
      password: 'password123',
    });

    expect(userRepo.create).toHaveBeenCalledTimes(1);
    const savedUserArg = userRepo.create.mock.calls[0][0];
    expect(savedUserArg.password).not.toBe('password123');
    expect(result).toEqual({
      id: 'user-123',
      name: 'John Doe',
      email: 'john@example.com',
      role: Role.USER,
    });
    expect((result as Record<string, unknown>).password).toBeUndefined();
  });
});


describe('AuthService - login', () => {
  let userRepo: jest.Mocked<IUserRepository>;
  let authService: AuthService;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test_jwt_secret';
    userRepo = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
    };
    authService = new AuthService(userRepo);
  });

  it('throws 400 if email or password is missing', async () => {
    await expect(
      authService.login({ email: '', password: 'password123' })
    ).rejects.toMatchObject({ statusCode: 400 });

    await expect(
      authService.login({ email: 'john@example.com', password: '' })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('throws 401 if user does not exist', async () => {
    userRepo.findByEmail.mockResolvedValue(null);

    await expect(
      authService.login({ email: 'unknown@example.com', password: 'password123' })
    ).rejects.toMatchObject({
      message: 'Invalid email or password',
      statusCode: 401,
    });
  });

  it('throws 401 if password does not match', async () => {
    const hashedPassword = await bcrypt.hash('correctPassword', 10);
    userRepo.findByEmail.mockResolvedValue({
      id: 'user-1',
      name: 'John Doe',
      email: 'john@example.com',
      password: hashedPassword,
      role: Role.USER,
      createdAt: new Date(),
    });

    await expect(
      authService.login({ email: 'john@example.com', password: 'wrongPassword' })
    ).rejects.toMatchObject({
      message: 'Invalid email or password',
      statusCode: 401,
    });
  });

  it('returns a signed JWT token and sanitized user payload on valid credentials', async () => {
    const hashedPassword = await bcrypt.hash('correctPassword', 10);
    userRepo.findByEmail.mockResolvedValue({
      id: 'user-1',
      name: 'John Doe',
      email: 'john@example.com',
      password: hashedPassword,
      role: Role.USER,
      createdAt: new Date(),
    });

    const result = await authService.login({
      email: 'john@example.com',
      password: 'correctPassword',
    });

    expect(result.token).toBeDefined();
    expect(typeof result.token).toBe('string');
    expect(result.user).toEqual({
      id: 'user-1',
      name: 'John Doe',
      email: 'john@example.com',
      role: Role.USER,
    });
  });
});