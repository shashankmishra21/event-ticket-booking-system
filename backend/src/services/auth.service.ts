import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { CreateUserDTO, IUserRepository } from '../interfaces/IUserRepository';
import { AppError } from '../utils/AppError';

export interface LoginDTO {
  email: string;
  password: string;
}

export class AuthService {
  constructor(private readonly userRepo: IUserRepository) {}

  async register(data: CreateUserDTO) {
    const { name, email, password } = data;

    if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
      throw new AppError(
        'Name, email, and password (minimum 6 characters) are required',
        400
      );
    }

    const existingUser = await this.userRepo.findByEmail(email);
    if (existingUser) {
      throw new AppError('Email already registered', 409);
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const createdUser = await this.userRepo.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: hashedPassword,
    });

    return {
      id: createdUser.id,
      name: createdUser.name,
      email: createdUser.email,
      role: createdUser.role,
    };
  }

  async login(data: LoginDTO) {
    const { email, password } = data;

    if (!email?.trim() || !password) {
      throw new AppError('Email and password are required', 400);
    }

    const user = await this.userRepo.findByEmail(email.trim().toLowerCase());
    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new AppError('Invalid email or password', 401);
    }

    const jwtSecret = process.env.JWT_SECRET || 'default_dev_secret';
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      jwtSecret,
      { expiresIn: '24h' }
    );

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }
}