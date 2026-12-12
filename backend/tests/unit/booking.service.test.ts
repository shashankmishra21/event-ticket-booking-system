import { BookingService } from '../../src/services/booking.service';
import { IBookingRepository } from '../../src/interfaces/IBookingRepository';
import { BookingStatus, Prisma } from '@prisma/client';

describe('BookingService - bookTickets (Unit)', () => {
  let bookingRepo: jest.Mocked<IBookingRepository>;
  let bookingService: BookingService;

  beforeEach(() => {
    bookingRepo = {
      bookTicketsAtomic: jest.fn(),
      findById: jest.fn(),
      findByUserId: jest.fn(),
      cancelBookingAtomic: jest.fn(),
    };
    bookingService = new BookingService(bookingRepo);
  });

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