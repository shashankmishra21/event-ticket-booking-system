import bcrypt from 'bcryptjs';
import { CreateUserDTO, IUserRepository } from '../interfaces/IUserRepository';
import { AppError } from '../utils/AppError';

    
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
}