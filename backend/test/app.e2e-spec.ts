import fs from 'node:fs';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, it } from 'vitest';
import { AppModule } from './../src/app.module.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  let mongo: MongoMemoryServer;

  beforeAll(async () => {
    const blenderCrt =
      'C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.crt';
    if (fs.existsSync(blenderCrt) && !process.env.PATH?.includes(blenderCrt)) {
      process.env.PATH = `${blenderCrt};${process.env.PATH ?? ''}`;
    }
    mongo = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongo.getUri('app_test');

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  }, 60000);

  afterAll(async () => {
    if (app) await app.close();
    if (mongo) await mongo.stop();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });
});
