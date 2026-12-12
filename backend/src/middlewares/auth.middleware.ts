import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { AppError } from '../utils/AppError';
import { AuthUserPayload } from '../types/express';

export const authenticate = (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication token missing or invalid', 401));
  }

  const token = authHeader.split(' ')[1];
  const jwtSecret = process.env.JWT_SECRET || 'default_dev_secret';

  try {
    const decoded = jwt.verify(token, jwtSecret) as AuthUserPayload;
    req.user = decoded;
    return next();
  } catch {
    return next(new AppError('Invalid or expired token', 401));
  }
};

export const authorizeAdmin = (
  req: Request,
  _res: Response,
  next: NextFunction

) => 
    {
  if (!req.user || req.user.role !== Role.ADMIN) {
    return next(new AppError('Access denied: Admin privileges required', 403));
  }


  return next();
};