import fs from 'node:fs';
import path from 'node:path';
import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';

describe('Anatomy API & MongoDB (E2E)', () => {
  let app: INestApplication;
  let mongo: MongoMemoryServer;

  beforeAll(async () => {
    const blenderCrt = 'C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.crt';
    if (fs.existsSync(blenderCrt) && !process.env.PATH?.includes(blenderCrt)) {
      process.env.PATH = `${blenderCrt};${process.env.PATH ?? ''}`;
    }
    mongo = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongo.getUri('anatomy_test');

    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();
  }, 60000);

  afterAll(async () => {
    if (app) await app.close();
    if (mongo) await mongo.stop();
  });

  it('GET /api/health returns ok and seeded counts', async () => {
    const res = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.counts.systems).toBe(10);
    expect(res.body.counts.organs).toBe(13);
    expect(res.body.counts.bones).toBe(206);
  });

  it('GET /api/systems returns all 10 anatomical systems including lymphatic', async () => {
    const res = await request(app.getHttpServer()).get('/api/systems').expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(10);
    const slugs = res.body.map((s: { slug: string }) => s.slug);
    expect(slugs).toContain('skeletal');
    expect(slugs).toContain('muscular');
    expect(slugs).toContain('cardiovascular');
    expect(slugs).toContain('nervous');
    expect(slugs).toContain('lymphatic');
  });

  it('GET /api/bones returns all 206 adult human bones and filters cleanly', async () => {
    const res = await request(app.getHttpServer()).get('/api/bones').expect(200);
    expect(res.body).toHaveLength(206);

    const femur = await request(app.getHttpServer())
      .get('/api/bones/femur-right')
      .expect(200);
    expect(femur.body.nameUz).toContain('son suyagi');
    expect(femur.body.nameLatin).toContain('Femur');

    const skull = await request(app.getHttpServer())
      .get('/api/bones?group=skull')
      .expect(200);
    expect(skull.body).toHaveLength(29);
  });

  it('GET /api/organs returns all 13 organs and all GLB files exist on disk', async () => {
    const res = await request(app.getHttpServer()).get('/api/organs').expect(200);
    expect(res.body).toHaveLength(13);

    const assetsRoot = path.resolve(process.cwd(), '..');
    expect(
      fs.existsSync(path.join(assetsRoot, 'assets/models/human_body.glb')),
    ).toBe(true);

    for (const organ of res.body) {
      expect(organ.nameUz).toBeTruthy();
      expect(organ.nameLatin).toBeTruthy();
      expect(organ.internalParts.length).toBeGreaterThanOrEqual(2);
      const rel = organ.modelUrl.replace(/^\//, '');
      expect(fs.existsSync(path.join(assetsRoot, rel))).toBe(true);
    }
  });

  it('GET /api/organs filters by system and search query', async () => {
    const dig = await request(app.getHttpServer())
      .get('/api/organs?system=digestive')
      .expect(200);
    expect(dig.body.length).toBeGreaterThanOrEqual(5);

    const search = await request(app.getHttpServer())
      .get('/api/organs?search=Yurak')
      .expect(200);
    expect(search.body.some((o: { slug: string }) => o.slug === 'heart')).toBe(
      true,
    );
  });

  it('GET /api/organs/heart returns internal parts and 404 for unknown', async () => {
    const heart = await request(app.getHttpServer())
      .get('/api/organs/heart')
      .expect(200);
    expect(heart.body.nameLatin).toBe('Cor');
    expect(heart.body.internalParts).toHaveLength(7);

    await request(app.getHttpServer())
      .get('/api/organs/nonexistent-organ')
      .expect(404);
  });

  it('POST /api/organs validates DTO and rejects invalid payloads', async () => {
    await request(app.getHttpServer())
      .post('/api/organs')
      .send({ slug: 'x' })
      .expect(400);
  });
});

