import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { Pool } from 'pg';
import { DATABASE_POOL } from '../database/database.constants';

export const TASK_LIST_SQL = `
  SELECT
    t.id,
    t.title,
    t.status,
    t.priority,
    t.assignee_email AS "assigneeEmail",
    t.created_at AS "createdAt",
    p.name AS "projectName"
  FROM challenge_004.tasks AS t
  JOIN challenge_004.projects AS p ON p.id = t.project_id
  WHERE t.status = $1
    AND DATE(t.created_at) = $2::date
  ORDER BY t.created_at DESC, t.id DESC
  LIMIT $3 OFFSET $4
`;

export type TaskListInput = {
  status: string;
  date: string;
  page: number;
  pageSize: number;
};

@Injectable()
export class TasksService implements OnModuleDestroy {
  constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

  async list(input: TaskListInput) {
    const offset = (input.page - 1) * input.pageSize;
    const [tasks, count] = await Promise.all([
      this.pool.query(TASK_LIST_SQL, [input.status, input.date, input.pageSize, offset]),
      this.pool.query(
        `SELECT COUNT(*)::int AS total
         FROM challenge_004.tasks AS t
         WHERE t.status = $1
           AND DATE(t.created_at) = $2::date`,
        [input.status, input.date],
      ),
    ]);

    return {
      items: tasks.rows,
      total: count.rows[0].total as number,
      page: input.page,
      pageSize: input.pageSize,
    };
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }
}
