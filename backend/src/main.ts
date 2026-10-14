import 'reflect-metadata';
import { resolve } from 'node:path';
import dotenv from 'dotenv';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  dotenv.config({ path: resolve(process.cwd(), '../.env') });
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  const port = Number(process.env.API_PORT ?? 3001);
  await app.listen(port, '127.0.0.1');
  console.log(`Slow Query API listening on http://localhost:${port}`);
}

void bootstrap();
