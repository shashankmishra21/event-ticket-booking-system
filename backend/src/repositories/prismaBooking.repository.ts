import { Booking, BookingStatus } from '@prisma/client';
import prisma from '../config/prisma';
import { IBookingRepository } from '../interfaces/IBookingRepository';
import { AppError } from '../utils/AppError';

export class PrismaBookingRepository implements IBookingRepository {
  async bookTicketsAtomic(
    userId: string,
    eventId: string,
    tickets: number
  ): Promise<Booking> {
    return prisma.$transaction(async (tx) => {
      // 1. Fetch event inside transaction
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) {
        throw new AppError('Event not found', 404);
      }
      

      // 2. Reject if event has already started
      if (event.dateTime <= new Date()) {
        throw new AppError('Cannot book tickets for an event that has already started', 400);
      }

      // 3. Atomically decrement seats only if sufficient seats remain (prevents overselling)
      const updated = await tx.event.updateMany({
        where: {
          id: eventId,
          seatsAvailable: { gte: tickets },
        },
        data: {
          seatsAvailable: { decrement: tickets },
        },
      });

      if (updated.count === 0) {
        throw new AppError('Not enough seats available', 400);
      }

      // 4. Compute totalPrice strictly on the server
      const totalPrice = Number(event.ticketPrice) * tickets;

      // 5. Create confirmed booking record
      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice,
          status: BookingStatus.CONFIRMED,
        },
      });
    });
  }

  async findById(id: string): Promise<Booking | null> {
    return prisma.booking.findUnique({ where: { id } });
  }

  async findByUserId(userId: string): Promise<Booking[]> {
    return prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
  }

  async cancelBookingAtomic(_bookingId: string, _userId: string): Promise<Booking> {
    throw new AppError('Not implemented', 501);
  }
}
