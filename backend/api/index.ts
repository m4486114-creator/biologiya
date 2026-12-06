import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { Request, Response } from 'express';
import { AppModule } from '../src/app.module.js';

let cachedHandler: ((req: Request, res: Response) => void) | null = null;

async function getHandler() {
  if (cachedHandler) return cachedHandler;

  if (!process.env.MONGODB_URI) {
    throw new Error(
      'MONGODB_URI muhit o‘zgaruvchisi sozlanmagan (MongoDB Atlas URI talab qilinadi).',
    );
  }

  const app = await NestFactory.create(AppModule);
  const corsOrigins = process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map((s) => s.trim())
    : true;

  app.enableCors({
    origin: corsOrigins,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  await app.init();
  const instance = app.getHttpAdapter().getInstance() as (
    req: Request,
    res: Response,
  ) => void;
  cachedHandler = instance;
  return cachedHandler;
}

export default async function handler(req: Request, res: Response) {
  const appHandler = await getHandler();
  return appHandler(req, res);
}

