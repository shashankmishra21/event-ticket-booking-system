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
    return prisma.$transaction(
      async (tx) => {
        // 1. Fetch event inside transaction
        const event = await tx.event.findUnique({ where: { id: eventId } });
        if (!event) {
          throw new AppError('Event not found', 404);
        }

        // 2. Reject if event has already started
        if (event.dateTime <= new Date()) {
          throw new AppError(
            'Cannot book tickets for an event that has already started',
            400
          );
        }

        // 3. Atomically decrement seats only if sufficient seats remain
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
      },
      {
        maxWait: 10000,
        timeout: 10000,
      }
    );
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

  async cancelBookingAtomic(
    bookingId: string,
    userId: string
  ): Promise<Booking> {
    return prisma.$transaction(
      async (tx) => {
        // 1. Fetch booking along with its event inside the transaction
        const booking = await tx.booking.findUnique({
          where: { id: bookingId },
          include: { event: true },
        });

        if (!booking) {
          throw new AppError('Booking not found', 404);
        }

        // 2. Ownership check: only the user who made the booking can cancel it
        if (booking.userId !== userId) {
          throw new AppError(
            'Forbidden: You can only cancel your own bookings',
            403
          );
        }

        // 3. Prevent cancelling an already-cancelled booking twice
        if (booking.status === BookingStatus.CANCELLED) {
          throw new AppError('Booking is already cancelled', 400);
        }

        // 4. Prevent cancelling once the event has started
        if (booking.event.dateTime <= new Date()) {
          throw new AppError(
            'Cannot cancel booking for an event that has already started',
            400
          );
        }

        // 5. Mark booking as CANCELLED and atomically restore tickets back to seatsAvailable
        const cancelledBooking = await tx.booking.update({
          where: { id: bookingId },
          data: { status: BookingStatus.CANCELLED },
        });

        await tx.event.update({
          where: { id: booking.eventId },
          data: {
            seatsAvailable: { increment: booking.tickets },
          },
        });

        return cancelledBooking;
      },
      {
        maxWait: 10000,
        timeout: 10000,
      }
    );
  }
}