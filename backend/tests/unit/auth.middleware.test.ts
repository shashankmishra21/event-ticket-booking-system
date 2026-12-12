import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { authenticate, authorizeAdmin } from '../../src/middlewares/auth.middleware';
import { AppError } from '../../src/utils/AppError';
import { Role } from '@prisma/client';

describe('Auth Middlewares', () => {
  const JWT_SECRET = 'test_jwt_secret';
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: jest.MockedFunction<NextFunction>;

  beforeEach(() => {
    process.env.JWT_SECRET = JWT_SECRET;
    req = { headers: {} };
    res = {};
    next = jest.fn();
  });

  describe('authenticate', () => {
    it('passes 401 AppError to next() when Authorization header is missing', () => {
      authenticate(req as Request, res as Response, next);

      expect(next).toHaveBeenCalledTimes(1);
      const err = next.mock.calls[0][0] as unknown as AppError;
      expect(err).toBeInstanceOf(AppError);
      expect(err.statusCode).toBe(401);
    });

    it('passes 401 AppError to next() when token is invalid or malformed', () => {
      req.headers = { authorization: 'Bearer invalid.token.here' };

      authenticate(req as Request, res as Response, next);

      expect(next).toHaveBeenCalledTimes(1);
      const err = next.mock.calls[0][0] as unknown as AppError;
      expect(err).toBeInstanceOf(AppError);
      expect(err.statusCode).toBe(401);
    });

    it('attaches decoded user payload to req.user and calls next() on valid token', () => {
      const token = jwt.sign(
        { userId: 'user-1', email: 'alice@example.com', role: Role.ADMIN },
        JWT_SECRET,
        { expiresIn: '1h' }
      );
      req.headers = { authorization: `Bearer ${token}` };

      authenticate(req as Request, res as Response, next);

      expect(req.user).toMatchObject({
        userId: 'user-1',
        email: 'alice@example.com',
        role: Role.ADMIN,
      });
      expect(next).toHaveBeenCalledWith();
    });
  });

  describe('authorizeAdmin', () => {
    it('passes 403 AppError to next() when user role is USER', () => {
      req.user = { userId: 'user-1', email: 'bob@example.com', role: Role.USER };

      authorizeAdmin(req as Request, res as Response, next);

      expect(next).toHaveBeenCalledTimes(1);
      const err = next.mock.calls[0][0] as unknown as AppError;
      expect(err).toBeInstanceOf(AppError);
      expect(err.statusCode).toBe(403);
    });

    it('calls next() without error when user role is ADMIN', () => {
      req.user = { userId: 'admin-1', email: 'admin@example.com', role: Role.ADMIN };

      authorizeAdmin(req as Request, res as Response, next);

      expect(next).toHaveBeenCalledWith();
    });
  });
});