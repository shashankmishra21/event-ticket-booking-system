import { Router } from 'express';
import { PrismaEventRepository } from '../repositories/prismaEvent.repository';
import { EventService } from '../services/event.service';
import { EventController } from '../controllers/event.controller';
import { authenticate, authorizeAdmin } from '../middlewares/auth.middleware';

const router = Router();

const eventRepository = new PrismaEventRepository();
const eventService = new EventService(eventRepository);
const eventController = new EventController(eventService);

router.get('/', authenticate, eventController.getUpcoming);
router.get('/search', authenticate, eventController.search);
router.post('/', authenticate, authorizeAdmin, eventController.create);
router.put('/:id', authenticate, authorizeAdmin, eventController.update);
router.delete('/:id', authenticate, authorizeAdmin, eventController.delete);

export default router;