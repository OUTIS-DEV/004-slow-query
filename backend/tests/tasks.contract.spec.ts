import 'reflect-metadata';
import type { Server } from 'node:http';
import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { TasksController } from '../src/tasks/tasks.controller';
import { TasksService } from '../src/tasks/tasks.service';
import { Pool } from 'pg';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module';
import { DATABASE_POOL } from '../src/database/database.constants';
import { TASK_LIST_SQL } from '../src/tasks/tasks.service';

type PlanNode = {
  'Node Type': string;
  'Relation Name'?: string;
  'Actual Rows'?: number;
  'Actual Loops'?: number;
  'Rows Removed by Filter'?: number;
  Plans?: PlanNode[];
};

let app: INestApplication;
let pool: Pool;
let server: Server;
const challengeDate = '2026-10-09';

beforeAll(async () => {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required. Copy .env.example to .env, then run npm run db:setup.');
  }
  Reflect.defineMetadata('design:paramtypes', [TasksService], TasksController);
  app = await NestFactory.create(AppModule, { logger: ['error'] });
  app.setGlobalPrefix('api');
  await app.init();
  pool = app.get<Pool>(DATABASE_POOL);
  const countResult = await pool.query<{ count: number }>('SELECT COUNT(*)::int AS count FROM challenge_004.tasks');
  if (countResult.rows[0].count < 100000) {
    throw new Error(`Seed at least 100,000 tasks before testing; found ${countResult.rows[0].count}. Run npm run db:setup.`);
  }
  server = app.getHttpServer();
}, 30000);

afterAll(async () => {
  if (app) await app.close();
});

describe('public task-list contract', () => {
  it('returns bounded, paginated task data with a total count', async () => {
    const response = await request(server)
      .get('/api/tasks')
      .query({ status: 'blocked', date: challengeDate, page: 1, pageSize: 20 });

    expect(response.status).toBe(200);
    expect(response.body.page).toBe(1);
    expect(response.body.pageSize).toBe(20);
    expect(response.body.total).toBeGreaterThan(20);
    expect(response.body.items).toHaveLength(20);
    expect(response.body.items[0]).toMatchObject({
      id: expect.any(String),
      title: expect.any(String),
      status: 'blocked',
      projectName: expect.any(String),
      assigneeEmail: expect.stringMatching(/@devboard\.test$/),
    });
  });

  it('returns matching rows newest first and keeps later pages disjoint', async () => {
    const first = await request(server)
      .get('/api/tasks')
      .query({ status: 'blocked', date: challengeDate, page: 1, pageSize: 20 });
    const second = await request(server)
      .get('/api/tasks')
      .query({ status: 'blocked', date: challengeDate, page: 2, pageSize: 20 });

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    const firstIds = new Set(first.body.items.map((task: { id: string }) => task.id));
    expect(second.body.items.every((task: { id: string }) => !firstIds.has(task.id))).toBe(true);
    const timestamps = first.body.items.map((task: { createdAt: string }) => Date.parse(task.createdAt));
    expect(timestamps).toEqual([...timestamps].sort((a, b) => b - a));
  });

  it('rejects invalid filters and prevents unbounded page sizes', async () => {
    const invalidStatus = await request(server).get('/api/tasks?status=unknown');
    const oversizedPage = await request(server)
      .get('/api/tasks')
      .query({ status: 'open', pageSize: 10000 });
    const unsafeOffset = await request(server)
      .get('/api/tasks')
      .query({ status: 'open', page: Number.MAX_SAFE_INTEGER, pageSize: 100 });
    const invalidDate = await request(server)
      .get('/api/tasks')
      .query({ status: 'open', date: '2026-02-31' });

    expect(invalidStatus.status).toBe(400);
    expect(oversizedPage.status).toBe(400);
    expect(unsafeOffset.status).toBe(400);
    expect(invalidDate.status).toBe(400);
  });

  it('uses a selective access plan for the seeded filtered query', async () => {
    const [planResult, countResult] = await Promise.all([
      pool.query(`EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${TASK_LIST_SQL}`, ['blocked', challengeDate, 50, 0]),
      pool.query<{ count: number }>('SELECT COUNT(*)::int AS count FROM challenge_004.tasks'),
    ]);
    const plan = (planResult.rows[0]['QUERY PLAN'] as { Plan: PlanNode }[])[0].Plan;
    const taskScans: PlanNode[] = [];
    const collectTaskScans = (node: PlanNode): void => {
      if (node['Relation Name'] === 'tasks') taskScans.push(node);
      node.Plans?.forEach(collectTaskScans);
    };
    collectTaskScans(plan);

    const rowsVisited = taskScans.reduce((total, node) => {
      const loops = node['Actual Loops'] ?? 1;
      return total
        + ((node['Actual Rows'] ?? 0) + (node['Rows Removed by Filter'] ?? 0)) * loops;
    }, 0);
    const tableRows = countResult.rows[0].count;

    expect(taskScans.length).toBeGreaterThan(0);
    expect(taskScans.some((node) => node['Node Type'] === 'Seq Scan')).toBe(false);
    expect(rowsVisited).toBeLessThan(tableRows * 0.1);
  });
});
