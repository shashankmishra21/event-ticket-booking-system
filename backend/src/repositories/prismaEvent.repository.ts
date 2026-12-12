import { Event } from '@prisma/client';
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

  async search(_filters: EventSearchFilters): Promise<Event[]> {
    return [];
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