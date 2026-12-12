import { Request, Response, NextFunction } from 'express';
import { EventService } from '../services/event.service';

export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const event = await this.eventService.createEvent(req.body);
      res.status(201).json({ event });
    } catch (error) {
      next(error);
    }
  };

  getUpcoming = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const events = await this.eventService.getUpcomingEvents();
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const event = await this.eventService.updateEvent(
        String(req.params.id),
        req.body
      );
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  };

  delete = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await this.eventService.deleteEvent(String(req.params.id));
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  search = async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Forward query strings directly to service for validation & filtering
      const events = await this.eventService.searchEvents(req.query);
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  }

  addSeats = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { seats } = req.body;
      const event = await this.eventService.addSeats(String(req.params.id), seats);
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  };

}