import { Booking } from '@prisma/client';

export interface IBookingRepository {
    
  /**
   * Atomically verifies the event exists, hasn't started, and has enough seats,
   * then decrements seatsAvailable and creates the Booking record in a single DB transaction.
   */

  bookTicketsAtomic(userId: string, eventId: string, tickets: number): Promise<Booking>;
  findById(id: string): Promise<Booking | null>;
  findByUserId(userId: string): Promise<Booking[]>;
  cancelBookingAtomic(bookingId: string, userId: string): Promise<Booking>;


}