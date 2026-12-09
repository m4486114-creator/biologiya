import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { AuthService } from '../src/auth/auth.service.js';

describe('Auth & Admin Stats (e2e)', () => {
  let app: INestApplication;
  let authService: AuthService;
  let mongo: MongoMemoryServer;

  beforeAll(async () => {
    process.env.JWT_SECRET = 'test-jwt-secret-key';
    process.env.ADMIN_EMAILS = 'admin@biologiya.uz';
    mongo = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongo.getUri('auth_test');
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    authService = app.get(AuthService);
  }, 60000);

  afterAll(async () => {
    if (app) await app.close();
    if (mongo) await mongo.stop();
  });

  it('deduplicates repeat Google logins and enforces AdminGuard on /api/admin/stats', async () => {
    // 1. Unauthenticated /api/admin/stats -> 401
    await request(app.getHttpServer()).get('/api/admin/stats').expect(401);

    // 2. Regular user upsert (twice -> loginCount 2, same user)
    const u1 = await authService.upsertGoogleUser({
      googleId: 'g-user-1',
      email: 'student@biologiya.uz',
      name: 'Talaba',
    });
    const u1Again = await authService.upsertGoogleUser({
      googleId: 'g-user-1',
      email: 'student@biologiya.uz',
      name: 'Talaba Updated',
    });
    expect(u1Again.id).toBe(u1.id);
    expect(u1Again.loginCount).toBe(2);
    expect(u1Again.role).toBe('user');

    const userToken = authService.signSessionToken(u1Again);
    // Regular user /api/auth/me -> 200
    const meRes = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    expect(meRes.body.user.email).toBe('student@biologiya.uz');

    // Regular user /api/admin/stats -> 403 Forbidden
    await request(app.getHttpServer())
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);

    // 3. Admin user -> 200 with stats & safe user list
    const admin = await authService.upsertGoogleUser({
      googleId: 'g-admin-1',
      email: 'admin@biologiya.uz',
      name: 'Admin User',
    });
    expect(admin.role).toBe('admin');
    const adminToken = authService.signSessionToken(admin);

    const statsRes = await request(app.getHttpServer())
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(statsRes.body.totalUsers).toBe(2);
    expect(statsRes.body.registeredToday).toBe(2);
    expect(statsRes.body.googleUsersCount).toBe(2);
    expect(statsRes.body.dailyChart).toHaveLength(7);
    expect(statsRes.body.weeklyChart).toHaveLength(4);
    expect(statsRes.body.users).toHaveLength(2);
    expect(statsRes.body.users[0]).not.toHaveProperty('googleId');
  });
});
