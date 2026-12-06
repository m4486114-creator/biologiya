import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ensureMongoUri, stopEmbeddedMongo } from './database/ensure-mongo.js';

async function bootstrap() {
  process.env.MONGODB_URI = await ensureMongoUri();

  const corsOrigins = process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map((s) => s.trim())
    : true;

  const app = await NestFactory.create(AppModule);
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

  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port, '127.0.0.1');
  console.log(`[NestJS] 3D Human Anatomy API running on http://127.0.0.1:${port}`);

  const shutdown = async () => {
    await app.close();
    await stopEmbeddedMongo();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

await bootstrap();
