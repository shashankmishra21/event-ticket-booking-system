import { BookingService } from '../../src/services/booking.service';
import { IBookingRepository } from '../../src/interfaces/IBookingRepository';
import { BookingStatus, Prisma } from '@prisma/client';


describe('BookingService (Unit)', () => {

    let bookingRepo: jest.Mocked<IBookingRepository>;
  let bookingService: BookingService;

  beforeEach(() => {
    bookingRepo = { bookTicketsAtomic: jest.fn(), findById: jest.fn(), findByUserId: jest.fn(),
      cancelBookingAtomic: jest.fn(),
    };
    bookingService = new BookingService(bookingRepo);
  });

  
  describe('bookTickets (Unit)', () => {
    it('throws 400 if tickets is 0, negative, decimal, or missing', async () => {
      await expect(
        bookingService.bookTickets('user-1', 'event-1', 0)
      ).rejects.toMatchObject({ statusCode: 400 });

      await expect(
        bookingService.bookTickets('user-1', 'event-1', -3)
      ).rejects.toMatchObject({ statusCode: 400 });

      await expect(
        bookingService.bookTickets('user-1', 'event-1', 2.5)
      ).rejects.toMatchObject({ statusCode: 400 });

      await expect(
        bookingService.bookTickets('user-1', 'event-1', undefined as unknown as number)
      ).rejects.toMatchObject({ statusCode: 400 });

      expect(bookingRepo.bookTicketsAtomic).not.toHaveBeenCalled();
    });

    it('delegates valid ticket booking to bookingRepo.bookTicketsAtomic', async () => {
      const mockBooking = {
        id: 'booking-1',
        userId: 'user-1',
        eventId: 'event-1',
        tickets: 3,
        totalPrice: new Prisma.Decimal(3000),
        status: BookingStatus.CONFIRMED,
        bookedAt: new Date(),
      };
      bookingRepo.bookTicketsAtomic.mockResolvedValue(mockBooking);

      const result = await bookingService.bookTickets('user-1', 'event-1', 3);

      expect(bookingRepo.bookTicketsAtomic).toHaveBeenCalledWith('user-1', 'event-1', 3);
      expect(result).toEqual(mockBooking);
    });
  });

  describe('getUserBookings (Unit)', () => {
    it('delegates to bookingRepo.findByUserId and returns the user bookings', async () => {
      const mockBookings = [
        {
          id: 'booking-2',
          userId: 'user-1',
          eventId: 'event-2',
          tickets: 1,
          totalPrice: new Prisma.Decimal(500),
          status: BookingStatus.CONFIRMED,
          bookedAt: new Date('2026-12-12T10:00:00Z'),
        },
        {
          id: 'booking-1',
          userId: 'user-1',
          eventId: 'event-1',
          tickets: 2,
          totalPrice: new Prisma.Decimal(1500),
          status: BookingStatus.CONFIRMED,
          bookedAt: new Date('2026-12-11T10:00:00Z'),
        },
      ];
      bookingRepo.findByUserId.mockResolvedValue(mockBookings);

      const result = await bookingService.getUserBookings('user-1');

      expect(bookingRepo.findByUserId).toHaveBeenCalledWith('user-1');
      expect(result).toEqual(mockBookings);
    });
  });

  describe('cancelBooking (Unit)', () => {
    it('throws 400 if bookingId is missing or empty', async () => {
      await expect(
        bookingService.cancelBooking('', 'user-1')
      ).rejects.toMatchObject({ statusCode: 400 });

      expect(bookingRepo.cancelBookingAtomic).not.toHaveBeenCalled();
    });

    it('delegates cancellation to bookingRepo.cancelBookingAtomic', async () => {
      const cancelledBooking = {
        id: 'booking-1',
        userId: 'user-1',
        eventId: 'event-1',
        tickets: 2,
        totalPrice: new Prisma.Decimal(1500),
        status: BookingStatus.CANCELLED,
        bookedAt: new Date(),
      };
      bookingRepo.cancelBookingAtomic.mockResolvedValue(cancelledBooking);

      const result = await bookingService.cancelBooking('booking-1', 'user-1');

      expect(bookingRepo.cancelBookingAtomic).toHaveBeenCalledWith('booking-1', 'user-1');
      expect(result.status).toBe(BookingStatus.CANCELLED);
    });
  });
});