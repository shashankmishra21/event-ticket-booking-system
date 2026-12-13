import { Router } from 'express';
import { PrismaBookingRepository } from '../repositories/prismaBooking.repository';
import { BookingService } from '../services/booking.service';
import { BookingController } from '../controllers/booking.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

const bookingRepository = new PrismaBookingRepository();
const bookingService = new BookingService(bookingRepository);
const bookingController = new BookingController(bookingService);

router.get('/me', authenticate, bookingController.getMyBookings);
router.post('/:id/cancel', authenticate, bookingController.cancel);

export default router;