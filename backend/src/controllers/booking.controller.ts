import { Request, Response, NextFunction } from 'express';
import { BookingService } from '../services/booking.service';


export class BookingController {
    
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const eventId = String(req.params.id);
      const { tickets } = req.body;

      const booking = await this.bookingService.bookTickets(userId, eventId, tickets);
      res.status(201).json({ booking });
    } catch (error) {
      next(error);
    }
  };

  getMyBookings = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const bookings = await this.bookingService.getUserBookings(userId);
      res.status(200).json({ bookings });
    } catch (error) {
      next(error);
    }
  };

  cancel = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const bookingId = String(req.params.id);


      const booking = await this.bookingService.cancelBooking(bookingId, userId);

      res.status(200).json({ booking });
    } catch (error) {
      next(error);
    }
  };
}
