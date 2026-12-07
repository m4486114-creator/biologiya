import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { Request, Response } from 'express';
import { AppModule } from '../src/app.module.js';

type ExpressHandler = (req: Request, res: Response) => void;

let cachedHandlerPromise: Promise<ExpressHandler> | null = null;

async function bootstrapHandler(): Promise<ExpressHandler> {
  if (!process.env.MONGODB_URI) {
    throw new Error(
      'MONGODB_URI muhit o‘zgaruvchisi sozlanmagan (MongoDB Atlas URI talab qilinadi).',
    );
  }

  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn'],
  });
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
  return app.getHttpAdapter().getInstance() as ExpressHandler;
}

function getHandler(): Promise<ExpressHandler> {
  if (!cachedHandlerPromise) {
    cachedHandlerPromise = bootstrapHandler().catch((err) => {
      cachedHandlerPromise = null;
      throw err;
    });
  }
  return cachedHandlerPromise;
}

export default async function handler(req: Request, res: Response) {
  try {
    const appHandler = await getHandler();
    return appHandler(req, res);
  } catch (err) {
    console.error('[Vercel NestJS Handler Error]', err);
    if (!res.headersSent) {
      res.status(500).json({
        statusCode: 500,
        message: 'Serverless API vaqtincha xatolik berdi. Qayta urinib ko‘ring.',
      });
    }
  }
}
