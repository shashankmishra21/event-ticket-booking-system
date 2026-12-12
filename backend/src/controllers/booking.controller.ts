import { Request, Response, NextFunction } from 'express';
import { BookingService } from '../services/booking.service';


export class BookingController {

    constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const eventId = req.params.id as string;
      const { tickets } = req.body;

      const booking = await this.bookingService.bookTickets(userId, eventId, tickets);
      res.status(201).json({ booking });
    } catch (error) {
      next(error);
    }
  };
}