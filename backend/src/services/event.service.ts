import { CreateEventDTO, EventSearchFilters, IEventRepository, UpdateEventDTO} from '../interfaces/IEventRepository';
import { AppError } from '../utils/AppError';



// Raw string values arriving from Express req.query
export interface SearchQueryInput {
  name?: string;
  venue?: string;
  category?: string;
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
}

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

  async searchEvents(query: SearchQueryInput) {
    const filters: EventSearchFilters = {};

    // 1. Normalize text filters
    if (query.name?.trim()) filters.name = query.name.trim();
    if (query.venue?.trim()) filters.venue = query.venue.trim();
    if (query.category?.trim()) filters.category = query.category.trim();

    // 2. Parse and validate price range
    if (query.minPrice !== undefined && query.minPrice !== '') {
      const min = Number(query.minPrice);
      if (Number.isNaN(min) || min < 0) {
        throw new AppError('minPrice must be a non-negative number', 400);
      }
      filters.minPrice = min;
    }

    if (query.maxPrice !== undefined && query.maxPrice !== '') {
      const max = Number(query.maxPrice);
      if (Number.isNaN(max) || max < 0) {
        throw new AppError('maxPrice must be a non-negative number', 400);
      }
      filters.maxPrice = max;
    }

    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      throw new AppError('minPrice cannot be greater than maxPrice', 400);
    }

    // 3. Parse and validate date range
    if (query.from) {
      const fromDate = new Date(query.from);
      if (Number.isNaN(fromDate.getTime())) {
        throw new AppError('Invalid from date', 400);
      }
      filters.from = fromDate;
    }

    if (query.to) {
      const toDate = new Date(query.to);
      if (Number.isNaN(toDate.getTime())) {
        throw new AppError('Invalid to date', 400);
      }
      filters.to = toDate;
    }

    if (filters.from && filters.to && filters.from > filters.to) {
      throw new AppError('from date cannot be after to date', 400);
    }

    return this.eventRepo.search(filters);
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

  async addSeats(id: string, seats: number) {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new AppError('Seats to add must be a whole number of at least 1', 400);
    }

    const existingEvent = await this.eventRepo.findById(id);
    if (!existingEvent) {
      throw new AppError('Event not found', 404);
    }

    return this.eventRepo.addSeats(id, seats);
  }


}