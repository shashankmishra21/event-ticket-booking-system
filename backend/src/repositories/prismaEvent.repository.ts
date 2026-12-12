import { Event, Prisma } from '@prisma/client';
import prisma from '../config/prisma';
import {
  CreateEventDTO,
  EventSearchFilters,
  IEventRepository,
  UpdateEventDTO,
} from '../interfaces/IEventRepository';

export class PrismaEventRepository implements IEventRepository {
  async findById(id: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { id } });
  }

  async findByEventCode(eventCode: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { eventCode } });
  }

  async findUpcoming(now: Date): Promise<Event[]> {
    return prisma.event.findMany({
      where: {
        dateTime: {
          gt: now,
        },
      },
      orderBy: {
        dateTime: 'asc',
      },
    });
  }

  async search(filters: EventSearchFilters): Promise<Event[]> {
    const where: Prisma.EventWhereInput = {};

    // Case-insensitive partial matches for text fields
    if (filters.name) {
      where.name = { contains: filters.name, mode: 'insensitive' };
    }
    if (filters.venue) {
      where.venue = { contains: filters.venue, mode: 'insensitive' };
    }
    if (filters.category) {
      where.category = { contains: filters.category, mode: 'insensitive' };
    }

    // Date range filter (from -> to)
    if (filters.from || filters.to) {
      where.dateTime = {
        ...(filters.from && { gte: filters.from }),
        ...(filters.to && { lte: filters.to }),
      };
    }

    // Price range filter (minPrice -> maxPrice)
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      where.ticketPrice = {
        ...(filters.minPrice !== undefined && { gte: filters.minPrice }),
        ...(filters.maxPrice !== undefined && { lte: filters.maxPrice }),
      };
    }

    return prisma.event.findMany({
      where,
      orderBy: { dateTime: 'asc' },
    });
  }

  async create(data: CreateEventDTO): Promise<Event> {
    return prisma.event.create({ data });
  }

  async update(id: string, data: UpdateEventDTO): Promise<Event> {
    return prisma.event.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<void> {
    await prisma.event.delete({ where: { id } });
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    return prisma.event.update({
      where: { id },
      data: { seatsAvailable: { increment: seats } },
    });
  }
}