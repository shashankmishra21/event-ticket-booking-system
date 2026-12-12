import { Router } from 'express';
import { PrismaUserRepository } from '../repositories/prismaUser.repository';
import { AuthService } from '../services/auth.service';
import { AuthController } from '../controllers/auth.controller';


const router = Router();


const userRepository = new PrismaUserRepository();
const authService = new AuthService(userRepository);
const authController = new AuthController(authService);

router.post('/register', authController.register);
router.post('/login', authController.login);

export default router;