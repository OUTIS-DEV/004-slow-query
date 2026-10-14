import { Module } from '@nestjs/common';
import { Pool } from 'pg';
import { DATABASE_POOL } from './database.constants';

@Module({
  providers: [
    {
      provide: DATABASE_POOL,
      useFactory: () => {
        const connectionString = process.env.DATABASE_URL;
        if (!connectionString) {
          throw new Error('DATABASE_URL is required. Copy .env.example to .env and configure PostgreSQL.');
        }
        return new Pool({ connectionString, max: 10 });
      },
    },
  ],
  exports: [DATABASE_POOL],
})
export class DatabaseModule {}
