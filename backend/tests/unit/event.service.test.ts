import { EventService } from '../../src/services/event.service';
import { IEventRepository } from '../../src/interfaces/IEventRepository';
import { Prisma } from '@prisma/client';

describe('EventService (Unit)', () => {
  let eventRepo: jest.Mocked<IEventRepository>;
  let eventService: EventService;

  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const mockEvent = {
    id: 'event-1',
    eventCode: 'EVT-101',
    name: 'Rock Concert',
    venue: 'Pune Arena',
    category: 'concert',
    dateTime: futureDate,
    ticketPrice: new Prisma.Decimal(1500),
    seatsAvailable: 100,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    eventRepo = {
      findById: jest.fn(),
      findByEventCode: jest.fn(),
      findUpcoming: jest.fn(),
      search: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      addSeats: jest.fn(),
    };
    eventService = new EventService(eventRepo);
  });

  describe('createEvent', () => {
    it('throws 400 if required fields are missing or price/seats are negative', async () => {
      await expect(
        eventService.createEvent({
          eventCode: '',
          name: 'Concert',
          venue: 'Arena',
          category: 'concert',
          dateTime: futureDate,
          ticketPrice: 500,
          seatsAvailable: 50,
        })
      ).rejects.toMatchObject({ statusCode: 400 });

      await expect(
        eventService.createEvent({
          eventCode: 'EVT-102',
          name: 'Concert',
          venue: 'Arena',
          category: 'concert',
          dateTime: futureDate,
          ticketPrice: -10,
          seatsAvailable: 50,
        })
      ).rejects.toMatchObject({ statusCode: 400 });

      expect(eventRepo.create).not.toHaveBeenCalled();
    });

    it('throws 409 if eventCode already exists', async () => {
      eventRepo.findByEventCode.mockResolvedValue(mockEvent);

      await expect(
        eventService.createEvent({
          eventCode: 'EVT-101',
          name: 'Another Show',
          venue: 'City Hall',
          category: 'theatre',
          dateTime: futureDate,
          ticketPrice: 800,
          seatsAvailable: 40,
        })
      ).rejects.toMatchObject({
        message: 'Event code already exists',
        statusCode: 409,
      });

      expect(eventRepo.create).not.toHaveBeenCalled();
    });

    it('creates and returns event when data is valid and eventCode is unique', async () => {
      eventRepo.findByEventCode.mockResolvedValue(null);
      eventRepo.create.mockResolvedValue(mockEvent);

      const created = await eventService.createEvent({
        eventCode: 'EVT-101',
        name: 'Rock Concert',
        venue: 'Pune Arena',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 1500,
        seatsAvailable: 100,
      });

      expect(eventRepo.create).toHaveBeenCalledTimes(1);
      expect(created.eventCode).toBe('EVT-101');
    });
  });

  describe('getUpcomingEvents', () => {
    it('delegates to findUpcoming with current timestamp', async () => {
      eventRepo.findUpcoming.mockResolvedValue([mockEvent]);

      const events = await eventService.getUpcomingEvents();

      expect(eventRepo.findUpcoming).toHaveBeenCalledWith(expect.any(Date));
      expect(events).toHaveLength(1);
    });
  });

  describe('updateEvent', () => {
    it('throws 404 if event does not exist', async () => {
      eventRepo.findById.mockResolvedValue(null);

      await expect(
        eventService.updateEvent('missing-id', { name: 'Updated Name' })
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    it('throws 409 if updating eventCode to one used by another event', async () => {
      eventRepo.findById.mockResolvedValue(mockEvent);
      eventRepo.findByEventCode.mockResolvedValue({
        ...mockEvent,
        id: 'event-2',
        eventCode: 'EVT-202',
      });

      await expect(
        eventService.updateEvent('event-1', { eventCode: 'EVT-202' })
      ).rejects.toMatchObject({
        message: 'Event code already exists',
        statusCode: 409,
      });
    });

    it('updates event when valid', async () => {
      eventRepo.findById.mockResolvedValue(mockEvent);
      eventRepo.update.mockResolvedValue({ ...mockEvent, name: 'Jazz Night' });

      const updated = await eventService.updateEvent('event-1', { name: 'Jazz Night' });

      expect(updated.name).toBe('Jazz Night');
    });
  });

  describe('deleteEvent', () => {
    it('throws 404 if event does not exist', async () => {
      eventRepo.findById.mockResolvedValue(null);

      await expect(eventService.deleteEvent('missing-id')).rejects.toMatchObject({
        statusCode: 404,
      });
    });

    it('deletes existing event', async () => {
      eventRepo.findById.mockResolvedValue(mockEvent);
      eventRepo.delete.mockResolvedValue();

      await eventService.deleteEvent('event-1');

      expect(eventRepo.delete).toHaveBeenCalledWith('event-1');
    });
  });

  describe('searchEvents', () => {
    it('throws 400 if minPrice or maxPrice is negative or NaN', async () => {
      await expect(
        eventService.searchEvents({ minPrice: '-50' })
      ).rejects.toMatchObject({ statusCode: 400 });

      await expect(
        eventService.searchEvents({ maxPrice: 'abc' })
      ).rejects.toMatchObject({ statusCode: 400 });

      expect(eventRepo.search).not.toHaveBeenCalled();
    });

    it('throws 400 if minPrice is greater than maxPrice', async () => {
      await expect(
        eventService.searchEvents({ minPrice: '1000', maxPrice: '500' })
      ).rejects.toMatchObject({
        message: 'minPrice cannot be greater than maxPrice',
        statusCode: 400,
      });

      expect(eventRepo.search).not.toHaveBeenCalled();
    });

    it('throws 400 if from or to is an invalid date or from > to', async () => {
      await expect(
        eventService.searchEvents({ from: 'not-a-date' })
      ).rejects.toMatchObject({ statusCode: 400 });

      await expect(
        eventService.searchEvents({
          from: '2026-12-25T00:00:00.000Z',
          to: '2026-12-20T00:00:00.000Z',
        })
      ).rejects.toMatchObject({
        message: 'from date cannot be after to date',
        statusCode: 400,
      });

      expect(eventRepo.search).not.toHaveBeenCalled();
    });

    it('parses valid query strings and forwards normalized filters to eventRepo.search', async () => {
      eventRepo.search.mockResolvedValue([mockEvent]);

      const results = await eventService.searchEvents({
        name: '  rock ',
        venue: ' pune ',
        category: ' CONCERT ',
        from: '2026-12-15T00:00:00.000Z',
        to: '2026-12-30T00:00:00.000Z',
        minPrice: '500',
        maxPrice: '2000',
      });

      expect(eventRepo.search).toHaveBeenCalledWith({
        name: 'rock',
        venue: 'pune',
        category: 'CONCERT',
        from: new Date('2026-12-15T00:00:00.000Z'),
        to: new Date('2026-12-30T00:00:00.000Z'),
        minPrice: 500,
        maxPrice: 2000,
      });
      expect(results).toEqual([mockEvent]);
    });
  });

  describe('addSeats', () => {
    it('throws 400 if seats is 0, negative, or non-integer', async () => {
      await expect(eventService.addSeats('event-1', 0)).rejects.toMatchObject({
        statusCode: 400,
      });
      await expect(eventService.addSeats('event-1', -10)).rejects.toMatchObject({
        statusCode: 400,
      });
      await expect(eventService.addSeats('event-1', 4.5)).rejects.toMatchObject({
        statusCode: 400,
      });

      expect(eventRepo.addSeats).not.toHaveBeenCalled();
    });

    it('throws 404 if event does not exist', async () => {
      eventRepo.findById.mockResolvedValue(null);

      await expect(eventService.addSeats('missing-id', 25)).rejects.toMatchObject({
        message: 'Event not found',
        statusCode: 404,
      });

      expect(eventRepo.addSeats).not.toHaveBeenCalled();
    });

    it('increments seatsAvailable when event exists and seats is a positive integer', async () => {
      eventRepo.findById.mockResolvedValue(mockEvent);
      eventRepo.addSeats.mockResolvedValue({
        ...mockEvent,
        seatsAvailable: 150,
      });

      const updated = await eventService.addSeats('event-1', 50);

      expect(eventRepo.addSeats).toHaveBeenCalledWith('event-1', 50);
      expect(updated.seatsAvailable).toBe(150);
    });
  });

});