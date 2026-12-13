import { IBookingRepository } from '../interfaces/IBookingRepository';
import { AppError } from '../utils/AppError';



export class BookingService {
    
  constructor(private readonly bookingRepo: IBookingRepository) {}

  async bookTickets(userId: string, eventId: string, tickets: number) {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new AppError('Tickets must be a whole number of at least 1', 400);
    }

    return this.bookingRepo.bookTicketsAtomic(userId, eventId, tickets);
  }

  async getUserBookings(userId: string) {
    return this.bookingRepo.findByUserId(userId);
  }

  async cancelBooking(bookingId: string, userId: string) {
    if (!bookingId?.trim()) {
      throw new AppError('Booking ID is required', 400);
    }

    return this.bookingRepo.cancelBookingAtomic(bookingId.trim(), userId);
  }
}
