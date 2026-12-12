import {
  CreateEventDTO,
  IEventRepository,
  UpdateEventDTO,
} from '../interfaces/IEventRepository';
import { AppError } from '../utils/AppError';

export class EventService {
  constructor(private readonly eventRepo: IEventRepository) {}

  async createEvent(data: CreateEventDTO) {
    const {
      eventCode,
      name,
      venue,
      category,
      dateTime,
      ticketPrice,
      seatsAvailable,
    } = data;

    if (
      !eventCode?.trim() ||
      !name?.trim() ||
      !venue?.trim() ||
      !category?.trim() ||
      !dateTime
    ) {
      throw new AppError('All event fields are required', 400);
    }

    if (
      typeof ticketPrice !== 'number' ||
      ticketPrice < 0 ||
      !Number.isInteger(seatsAvailable) ||
      seatsAvailable < 0
    ) {
      throw new AppError(
        'Ticket price must be >= 0 and seatsAvailable must be a non-negative integer',
        400
      );
    }

    const parsedDate = new Date(dateTime);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new AppError('Invalid event dateTime', 400);
    }

    const normalizedCode = eventCode.trim();
    const existing = await this.eventRepo.findByEventCode(normalizedCode);
    if (existing) {
      throw new AppError('Event code already exists', 409);
    }

    return this.eventRepo.create({
      eventCode: normalizedCode,
      name: name.trim(),
      venue: venue.trim(),
      category: category.trim(),
      dateTime: parsedDate,
      ticketPrice,
      seatsAvailable,
    });
  }

  async getUpcomingEvents() {
    return this.eventRepo.findUpcoming(new Date());
  }

  async updateEvent(id: string, data: UpdateEventDTO) {
    const existingEvent = await this.eventRepo.findById(id);
    if (!existingEvent) {
      throw new AppError('Event not found', 404);
    }

    if (data.eventCode !== undefined) {
      const normalizedCode = data.eventCode.trim();
      if (!normalizedCode) {
        throw new AppError('Event code cannot be empty', 400);
      }

      const duplicate = await this.eventRepo.findByEventCode(normalizedCode);
      if (duplicate && duplicate.id !== id) {
        throw new AppError('Event code already exists', 409);
      }
      data.eventCode = normalizedCode;
    }

    if (
      data.ticketPrice !== undefined &&
      (typeof data.ticketPrice !== 'number' || data.ticketPrice < 0)
    ) {
      throw new AppError('Ticket price must be >= 0', 400);
    }

    if (
      data.seatsAvailable !== undefined &&
      (!Number.isInteger(data.seatsAvailable) || data.seatsAvailable < 0)
    ) {
      throw new AppError('Seats available must be a non-negative integer', 400);
    }

    if (data.dateTime !== undefined) {
      const parsedDate = new Date(data.dateTime);
      if (Number.isNaN(parsedDate.getTime())) {
        throw new AppError('Invalid event dateTime', 400);
      }
      data.dateTime = parsedDate;
    }

    return this.eventRepo.update(id, data);
  }

  async deleteEvent(id: string) {
    const existingEvent = await this.eventRepo.findById(id);
    if (!existingEvent) {
      throw new AppError('Event not found', 404);
    }

    await this.eventRepo.delete(id);
  }
}