import crypto from 'node:crypto';
import {
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema.js';

export interface SessionPayload {
  sub: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
  exp: number;
}

export interface SafeUser {
  id: string;
  email: string;
  name: string;
  picture: string;
  provider: string;
  role: 'user' | 'admin';
  loginCount: number;
  lastLoginAt: string;
  createdAt: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  private getJwtSecret(): string {
    return (
      process.env.JWT_SECRET ||
      process.env.MONGODB_URI ||
      'biologiya-dev-session-secret'
    );
  }

  private getAdminEmails(): Set<string> {
    const raw = process.env.ADMIN_EMAILS ?? '';
    return new Set(
      raw
        .split(',')
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean),
    );
  }

  isGoogleConfigured(): boolean {
    return Boolean(
      process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
    );
  }

  getGoogleAuthUrl(redirectUri: string, state: string): string {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId || !process.env.GOOGLE_CLIENT_SECRET) {
      throw new ServiceUnavailableException(
        'Google OAuth is not configured on the server (missing GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET).',
      );
    }
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'online',
      prompt: 'select_account',
      state,
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  async exchangeGoogleCode(
    code: string,
    redirectUri: string,
  ): Promise<{ token: string; user: SafeUser }> {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      throw new ServiceUnavailableException('Google OAuth is not configured.');
    }

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      throw new UnauthorizedException('Google OAuth token exchange failed.');
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      throw new UnauthorizedException('Missing Google access token.');
    }

    const profileRes = await fetch(
      'https://openidconnect.googleapis.com/v1/userinfo',
      {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      },
    );
    if (!profileRes.ok) {
      throw new UnauthorizedException('Failed to load Google user profile.');
    }

    const profile = (await profileRes.json()) as {
      sub?: string;
      email?: string;
      name?: string;
      picture?: string;
    };
    if (!profile.email) {
      throw new UnauthorizedException('Google profile has no email.');
    }

    const user = await this.upsertGoogleUser({
      googleId: profile.sub ?? profile.email,
      email: profile.email,
      name: profile.name ?? profile.email.split('@')[0],
      picture: profile.picture ?? '',
    });

    const token = this.signSessionToken(user);
    return { token, user };
  }

  async upsertGoogleUser(profile: {
    googleId: string;
    email: string;
    name: string;
    picture?: string;
  }): Promise<SafeUser> {
    const email = profile.email.trim().toLowerCase();
    const isAdmin = this.getAdminEmails().has(email);

    const existing = await this.userModel.findOne({
      $or: [{ googleId: profile.googleId }, { email }],
    });

    let doc: UserDocument;
    if (existing) {
      existing.googleId = profile.googleId;
      existing.name = profile.name || existing.name;
      existing.picture = profile.picture ?? existing.picture;
      existing.lastLoginAt = new Date();
      existing.loginCount = (existing.loginCount ?? 0) + 1;
      if (isAdmin) existing.role = 'admin';
      doc = await existing.save();
    } else {
      doc = await this.userModel.create({
        googleId: profile.googleId,
        email,
        name: profile.name,
        picture: profile.picture ?? '',
        provider: 'google',
        role: isAdmin ? 'admin' : 'user',
        lastLoginAt: new Date(),
        loginCount: 1,
      });
    }

    return this.toSafeUser(doc);
  }

  signSessionToken(user: SafeUser): string {
    const header = Buffer.from(
      JSON.stringify({ alg: 'HS256', typ: 'JWT' }),
    ).toString('base64url');
    const payload: SessionPayload = {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7,
    };
    const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const sig = crypto
      .createHmac('sha256', this.getJwtSecret())
      .update(`${header}.${body}`)
      .digest('base64url');
    return `${header}.${body}.${sig}`;
  }

  verifySessionToken(token: string): SessionPayload | null {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expected = crypto
      .createHmac('sha256', this.getJwtSecret())
      .update(`${header}.${body}`)
      .digest('base64url');
    if (sig.length !== expected.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
      return null;
    }
    try {
      const payload = JSON.parse(
        Buffer.from(body, 'base64url').toString('utf8'),
      ) as SessionPayload;
      if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
        return null;
      }
      return payload;
    } catch {
      return null;
    }
  }

  async findSafeUserById(id: string): Promise<SafeUser | null> {
    const doc = await this.userModel.findById(id).lean();
    if (!doc) return null;
    return this.toSafeUser(doc);
  }

  async getAdminStats() {
    const now = new Date();
    const startToday = new Date(now);
    startToday.setHours(0, 0, 0, 0);
    const d7 = new Date(now.getTime() - 7 * 86400_000);
    const d30 = new Date(now.getTime() - 30 * 86400_000);

    const allUsers = await this.userModel
      .find()
      .sort({ createdAt: -1 })
      .lean();

    const safeUsers = allUsers.map((u) => this.toSafeUser(u));
    const totalUsers = safeUsers.length;
    const registeredToday = allUsers.filter(
      (u) => u.createdAt && new Date(u.createdAt) >= startToday,
    ).length;
    const registeredLast7Days = allUsers.filter(
      (u) => u.createdAt && new Date(u.createdAt) >= d7,
    ).length;
    const registeredLast30Days = allUsers.filter(
      (u) => u.createdAt && new Date(u.createdAt) >= d30,
    ).length;
    const googleUsersCount = allUsers.filter(
      (u) => u.provider === 'google',
    ).length;
    const activeLast7Days = allUsers.filter(
      (u) => u.lastLoginAt && new Date(u.lastLoginAt) >= d7,
    ).length;

    const dailyChart: { date: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const day = new Date(now.getTime() - i * 86400_000);
      const key = day.toISOString().slice(0, 10);
      const count = allUsers.filter(
        (u) => u.createdAt && new Date(u.createdAt).toISOString().slice(0, 10) === key,
      ).length;
      dailyChart.push({ date: key, count });
    }

    const weeklyChart: { week: string; count: number }[] = [];
    for (let w = 3; w >= 0; w--) {
      const wEnd = new Date(now.getTime() - w * 7 * 86400_000);
      const wStart = new Date(wEnd.getTime() - 7 * 86400_000);
      const count = allUsers.filter((u) => {
        if (!u.createdAt) return false;
        const d = new Date(u.createdAt);
        return d >= wStart && d <= wEnd;
      }).length;
      weeklyChart.push({
        week: w === 0 ? 'Bu hafta' : `${w + 1}-hafta`,
        count,
      });
    }

    return {
      totalUsers,
      registeredToday,
      registeredLast7Days,
      registeredLast30Days,
      googleUsersCount,
      activeLast7Days,
      dailyChart,
      weeklyChart,
      users: safeUsers,
    };
  }

  private toSafeUser(doc: {
    _id: unknown;
    email: string;
    name: string;
    picture?: string;
    provider?: string;
    role?: 'user' | 'admin';
    loginCount?: number;
    lastLoginAt?: Date;
    createdAt?: Date;
  }): SafeUser {
    return {
      id: String(doc._id),
      email: doc.email,
      name: doc.name,
      picture: doc.picture ?? '',
      provider: doc.provider ?? 'google',
      role: doc.role ?? 'user',
      loginCount: doc.loginCount ?? 1,
      lastLoginAt: (doc.lastLoginAt ?? new Date()).toISOString(),
      createdAt: (doc.createdAt ?? new Date()).toISOString(),
    };
  }
}
