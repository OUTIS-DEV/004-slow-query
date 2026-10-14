import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { TasksService } from './tasks.service';

const statuses = new Set(['open', 'blocked', 'in_progress', 'done']);
const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

function isCalendarDate(value: string): boolean {
  if (!isoDatePattern.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

function positiveInteger(value: string | undefined, fallback: number, name: string): number {
  if (value === undefined) return fallback;
  if (!/^\d+$/.test(value)) throw new BadRequestException(`${name} must be a positive integer`);
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new BadRequestException(`${name} must be a positive integer`);
  }
  return parsed;
}

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  list(
    @Query('status') status: string,
    @Query('date') date: string | undefined,
    @Query('page') rawPage: string | undefined,
    @Query('pageSize') rawPageSize: string | undefined,
  ) {
    if (!statuses.has(status)) {
      throw new BadRequestException(`status must be one of: ${[...statuses].join(', ')}`);
    }

    const selectedDate = date ?? '2026-10-09';
    if (!isCalendarDate(selectedDate)) {
      throw new BadRequestException('date must be a valid YYYY-MM-DD calendar date');
    }

    const page = positiveInteger(rawPage, 1, 'page');
    const pageSize = positiveInteger(rawPageSize, 50, 'pageSize');
    if (pageSize > 100) {
      throw new BadRequestException('pageSize cannot exceed 100');
    }
    if (!Number.isSafeInteger((page - 1) * pageSize)) {
      throw new BadRequestException('page and pageSize produce an invalid offset');
    }

    return this.tasksService.list({ status, date: selectedDate, page, pageSize });
  }
}
