import { Router } from 'express';
import { PrismaEventRepository } from '../repositories/prismaEvent.repository';
import { EventService } from '../services/event.service';
import { EventController } from '../controllers/event.controller';
import { PrismaBookingRepository } from '../repositories/prismaBooking.repository';
import { BookingService } from '../services/booking.service';
import { BookingController } from '../controllers/booking.controller';
import { authenticate, authorizeAdmin } from '../middlewares/auth.middleware';

const router = Router();

const eventRepository = new PrismaEventRepository();
const eventService = new EventService(eventRepository);
const eventController = new EventController(eventService);

const bookingRepository = new PrismaBookingRepository();
const bookingService = new BookingService(bookingRepository);
const bookingController = new BookingController(bookingService);

router.get('/', authenticate, eventController.getUpcoming);
router.get('/search', authenticate, eventController.search);
router.post('/', authenticate, authorizeAdmin, eventController.create);
router.put('/:id', authenticate, authorizeAdmin, eventController.update);
router.delete('/:id', authenticate, authorizeAdmin, eventController.delete);

// Booking & Seat Management; 
// nested under /api/events/:id
router.post('/:id/book', authenticate, bookingController.book);
router.post('/:id/add-seats', authenticate, authorizeAdmin, eventController.addSeats);

export default router;