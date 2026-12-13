import crypto from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { EskizSmsService } from './eskiz-sms.service.js';
import { OtpCode, OtpCodeDocument } from './schemas/otp-code.schema.js';
import { User, UserDocument } from './schemas/user.schema.js';

export interface SessionPayload {
  sub: string;
  email: string;
  phone: string;
  name: string;
  role: 'user' | 'admin';
  exp: number;
}

export interface SafeUser {
  id: string;
  email: string;
  emailVerified: boolean;
  phone: string;
  phoneVerified: boolean;
  name: string;
  picture: string;
  provider: string;
  authProviders: string[];
  role: 'user' | 'admin';
  loginCount: number;
  lastLoginAt: string;
  lastActiveAt: string;
  isActive: boolean;
  createdAt: string;
}

const UZ_MOBILE_REGEX =
  /^\+998(20|33|50|55|70|71|77|88|90|91|93|94|95|97|98|99)\d{7}$/;

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(OtpCode.name) private readonly otpModel: Model<OtpCodeDocument>,
    private readonly eskizSmsService: EskizSmsService,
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

  private getAdminPhones(): Set<string> {
    const raw = process.env.ADMIN_PHONES ?? '';
    return new Set(
      raw
        .split(',')
        .map((p) => p.replace(/[\s\-()]/g, '').trim())
        .filter(Boolean),
    );
  }

  isGoogleConfigured(): boolean {
    return Boolean(
      process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
    );
  }

  isSmsConfigured(): boolean {
    return this.eskizSmsService.isConfigured();
  }

  normalizeUzPhone(input: string): string {
    const cleaned = String(input ?? '').replace(/[\s\-()]/g, '').trim();
    const withPlus = cleaned.startsWith('998') ? `+${cleaned}` : cleaned;
    if (!withPlus.startsWith('+998')) {
      throw new BadRequestException(
        'Faqat +998 bilan boshlanadigan O‘zbekiston telefon raqamlari qabul qilinadi.',
      );
    }
    if (!UZ_MOBILE_REGEX.test(withPlus)) {
      throw new BadRequestException(
        'O‘zbekiston mobil raqami formati noto‘g‘ri (masalan: +998 90 123 45 67).',
      );
    }
    return withPlus;
  }

  private hashOtpCode(phone: string, code: string): string {
    return crypto
      .createHmac('sha256', this.getJwtSecret())
      .update(`${phone}:${code}`)
      .digest('hex');
  }

  async sendPhoneOtp(
    phoneInput: string,
    ip = '',
  ): Promise<{
    ok: true;
    phone: string;
    expiresInSeconds: number;
    resendCooldownSeconds: number;
  }> {
    const phone = this.normalizeUzPhone(phoneInput);

    if (!this.eskizSmsService.isConfigured()) {
      throw new ServiceUnavailableException(
        'SMS provayder sozlanmagan (ESKIZ_EMAIL / ESKIZ_PASSWORD mavjud emas).',
      );
    }

    const now = new Date();
    const latest = await this.otpModel
      .findOne({ phone })
      .sort({ createdAt: -1 })
      .lean();

    if (latest?.lastSentAt) {
      const elapsedMs = now.getTime() - new Date(latest.lastSentAt).getTime();
      if (elapsedMs < 60_000) {
        const retryAfterSeconds = Math.ceil((60_000 - elapsedMs) / 1000);
        throw new HttpException(
          {
            message: `Kodni qayta yuborish uchun ${retryAfterSeconds} soniya kuting.`,
            retryAfterSeconds,
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }

    const fifteenMinutesAgo = new Date(now.getTime() - 15 * 60_000);
    const recentPhoneCount = await this.otpModel.countDocuments({
      phone,
      createdAt: { $gte: fifteenMinutesAgo },
    });
    if (recentPhoneCount >= 5) {
      throw new HttpException(
        'Ushbu raqamga juda ko‘p SMS so‘rov yuborildi. 15 daqiqadan keyin urinib ko‘ring.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    if (ip) {
      const recentIpCount = await this.otpModel.countDocuments({
        ip,
        createdAt: { $gte: fifteenMinutesAgo },
      });
      if (recentIpCount >= 10) {
        throw new HttpException(
          'Juda ko‘p SMS so‘rovlari yuborildi. Keyinroq urinib ko‘ring.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const codeHash = this.hashOtpCode(phone, code);

    await this.eskizSmsService.sendSms(
      phone,
      `BIOLOGIYA 3D Anatomiya Lab: tasdiqlash kodi ${code}. Kod 5 daqiqa amal qiladi.`,
    );

    await this.otpModel.updateMany(
      { phone, used: false },
      { $set: { used: true } },
    );

    await this.otpModel.create({
      phone,
      codeHash,
      expiresAt: new Date(now.getTime() + 5 * 60_000),
      attempts: 0,
      maxAttempts: 5,
      used: false,
      lastSentAt: now,
      sendCount: 1,
      ip,
    });

    return {
      ok: true,
      phone,
      expiresInSeconds: 300,
      resendCooldownSeconds: 60,
    };
  }

  async verifyPhoneOtp(
    phoneInput: string,
    codeInput: string,
    currentUserId?: string,
  ): Promise<{ token: string; user: SafeUser }> {
    const phone = this.normalizeUzPhone(phoneInput);
    const code = String(codeInput ?? '').trim();
    if (!/^\d{6}$/.test(code)) {
      throw new BadRequestException(
        'Tasdiqlash kodi 6 xonali raqamdan iborat bo‘lishi kerak.',
      );
    }

    const otp = await this.otpModel
      .findOne({ phone })
      .sort({ createdAt: -1 });

    if (!otp) {
      throw new BadRequestException(
        'Tasdiqlash kodi topilmadi. Avval SMS kod yuboring.',
      );
    }
    if (otp.used) {
      throw new BadRequestException(
        'Ushbu tasdiqlash kodi allaqachon ishlatilgan. Yangi kod so‘rang.',
      );
    }
    if (otp.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException(
        'Tasdiqlash kodining 5 daqiqalik muddati tugagan. Yangi kod so‘rang.',
      );
    }
    if (otp.attempts >= otp.maxAttempts) {
      throw new HttpException(
        'Noto‘g‘ri kod urinishlari limiti tugadi. Yangi kod so‘rang.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const expectedHash = this.hashOtpCode(phone, code);
    const match =
      otp.codeHash.length === expectedHash.length &&
      crypto.timingSafeEqual(
        Buffer.from(otp.codeHash),
        Buffer.from(expectedHash),
      );

    if (!match) {
      otp.attempts += 1;
      await otp.save();
      const remaining = Math.max(0, otp.maxAttempts - otp.attempts);
      throw new UnauthorizedException(
        `Tasdiqlash kodi noto‘g‘ri. Qolgan urinishlar: ${remaining}`,
      );
    }

    otp.used = true;
    otp.usedAt = new Date();
    await otp.save();

    const now = new Date();
    const isAdminPhone = this.getAdminPhones().has(phone);
    let doc: UserDocument;

    if (currentUserId) {
      const current = await this.userModel.findById(currentUserId);
      if (!current) {
        throw new UnauthorizedException('Joriy foydalanuvchi topilmadi.');
      }
      const duplicate = await this.userModel.findOne({
        phone,
        _id: { $ne: current._id },
      });
      if (duplicate) {
        throw new ConflictException(
          'Ushbu telefon raqami boshqa profilga biriktirilgan.',
        );
      }
      current.phone = phone;
      current.phoneVerified = true;
      current.phoneVerifiedAt = now;
      current.lastLoginAt = now;
      const providers = new Set(current.authProviders ?? [current.provider]);
      providers.add('phone');
      current.authProviders = Array.from(providers);
      if (isAdminPhone) current.role = 'admin';
      doc = await current.save();
    } else {
      const existing = await this.userModel.findOne({ phone });
      if (existing) {
        existing.phoneVerified = true;
        existing.phoneVerifiedAt = existing.phoneVerifiedAt ?? now;
        existing.lastLoginAt = now;
        existing.loginCount = (existing.loginCount ?? 0) + 1;
        const providers = new Set(existing.authProviders ?? [existing.provider]);
        providers.add('phone');
        existing.authProviders = Array.from(providers);
        if (isAdminPhone) existing.role = 'admin';
        doc = await existing.save();
      } else {
        doc = await this.userModel.create({
          phone,
          phoneVerified: true,
          phoneVerifiedAt: now,
          name: phone,
          picture: '',
          provider: 'phone',
          authProviders: ['phone'],
          role: isAdminPhone ? 'admin' : 'user',
          lastLoginAt: now,
          loginCount: 1,
        });
      }
    }

    const user = this.toSafeUser(doc);
    const token = this.signSessionToken(user);
    return { token, user };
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

  async verifyGoogleIdToken(idToken: string): Promise<{
    sub: string;
    email: string;
    emailVerified: boolean;
    name: string;
    picture: string;
  }> {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      throw new ServiceUnavailableException('Google OAuth is not configured.');
    }
    if (!idToken || typeof idToken !== 'string') {
      throw new BadRequestException('Google ID token talab qilinadi.');
    }

    const res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
    );
    if (!res.ok) {
      throw new UnauthorizedException('Google ID token tekshiruvdan o‘tmadi.');
    }

    const payload = (await res.json()) as {
      aud?: string;
      iss?: string;
      sub?: string;
      email?: string;
      email_verified?: boolean | string;
      name?: string;
      picture?: string;
    };

    if (payload.aud !== clientId) {
      throw new UnauthorizedException('Google ID token auditoriyasi mos emas.');
    }
    if (
      payload.iss !== 'accounts.google.com' &&
      payload.iss !== 'https://accounts.google.com'
    ) {
      throw new UnauthorizedException('Google ID token manbasi noto‘g‘ri.');
    }
    const emailVerified =
      payload.email_verified === true || payload.email_verified === 'true';
    if (!emailVerified || !payload.email || !payload.sub) {
      throw new UnauthorizedException(
        'Google hisobi yoki email manzili tasdiqlanmagan.',
      );
    }

    return {
      sub: payload.sub,
      email: payload.email,
      emailVerified: true,
      name: payload.name ?? payload.email.split('@')[0],
      picture: payload.picture ?? '',
    };
  }

  async loginWithGoogleIdToken(
    credential: string,
  ): Promise<{ token: string; user: SafeUser }> {
    const verified = await this.verifyGoogleIdToken(credential);
    const user = await this.upsertGoogleUser({
      googleId: verified.sub,
      email: verified.email,
      emailVerified: verified.emailVerified,
      name: verified.name,
      picture: verified.picture,
    });
    const token = this.signSessionToken(user);
    return { token, user };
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

    const tokenJson = (await tokenRes.json()) as {
      access_token?: string;
      id_token?: string;
    };

    if (tokenJson.id_token) {
      const verified = await this.verifyGoogleIdToken(tokenJson.id_token);
      const user = await this.upsertGoogleUser({
        googleId: verified.sub,
        email: verified.email,
        emailVerified: verified.emailVerified,
        name: verified.name,
        picture: verified.picture,
      });
      const token = this.signSessionToken(user);
      return { token, user };
    }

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
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };
    if (!profile.email || profile.email_verified === false) {
      throw new UnauthorizedException(
        'Google profile has no verified email.',
      );
    }

    const user = await this.upsertGoogleUser({
      googleId: profile.sub ?? profile.email,
      email: profile.email,
      emailVerified: Boolean(profile.email_verified ?? true),
      name: profile.name ?? profile.email.split('@')[0],
      picture: profile.picture ?? '',
    });

    const token = this.signSessionToken(user);
    return { token, user };
  }

  async upsertGoogleUser(profile: {
    googleId: string;
    email: string;
    emailVerified?: boolean;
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
      existing.email = email;
      existing.emailVerified = profile.emailVerified ?? true;
      existing.name = profile.name || existing.name;
      existing.picture = profile.picture ?? existing.picture;
      existing.lastLoginAt = new Date();
      existing.loginCount = (existing.loginCount ?? 0) + 1;
      const providers = new Set(existing.authProviders ?? [existing.provider]);
      providers.add('google');
      existing.authProviders = Array.from(providers);
      if (isAdmin) existing.role = 'admin';
      doc = await existing.save();
    } else {
      doc = await this.userModel.create({
        googleId: profile.googleId,
        email,
        emailVerified: profile.emailVerified ?? true,
        name: profile.name,
        picture: profile.picture ?? '',
        provider: 'google',
        authProviders: ['google'],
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
      phone: user.phone,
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

  private readonly anonymousVisitsByDate = new Map<string, number>();
  private anonymousVisitsTotal = 0;

  recordAnonymousVisit(): { ok: true } {
    const key = new Date().toISOString().slice(0, 10);
    this.anonymousVisitsTotal += 1;
    this.anonymousVisitsByDate.set(
      key,
      (this.anonymousVisitsByDate.get(key) ?? 0) + 1,
    );
    return { ok: true };
  }

  async findSafeUserById(id: string): Promise<SafeUser | null> {
    const doc = await this.userModel
      .findByIdAndUpdate(
        id,
        { $set: { lastActiveAt: new Date() } },
        { new: true },
      )
      .lean();
    if (!doc) return null;
    return this.toSafeUser(doc);
  }

  async getAdminStats() {
    const now = new Date();
    const startToday = new Date(now);
    startToday.setHours(0, 0, 0, 0);
    const d7 = new Date(now.getTime() - 7 * 86400_000);
    const d30 = new Date(now.getTime() - 30 * 86400_000);
    const activeCutoff = new Date(now.getTime() - 15 * 60_000);
    const todayKey = now.toISOString().slice(0, 10);

    const allUsers = await this.userModel
      .find()
      .sort({ lastLoginAt: -1, createdAt: -1 })
      .lean();

    const safeUsers = allUsers.map((u) => this.toSafeUser(u));
    const totalUsers = safeUsers.length;
    const registeredToday = allUsers.filter(
      (u) => u.createdAt && new Date(u.createdAt) >= startToday,
    ).length;
    const loggedInToday = allUsers.filter(
      (u) => u.lastLoginAt && new Date(u.lastLoginAt) >= startToday,
    ).length;
    const registeredLast7Days = allUsers.filter(
      (u) => u.createdAt && new Date(u.createdAt) >= d7,
    ).length;
    const loggedInLast7Days = allUsers.filter(
      (u) => u.lastLoginAt && new Date(u.lastLoginAt) >= d7,
    ).length;
    const registeredLast30Days = allUsers.filter(
      (u) => u.createdAt && new Date(u.createdAt) >= d30,
    ).length;
    const loggedInLast30Days = allUsers.filter(
      (u) => u.lastLoginAt && new Date(u.lastLoginAt) >= d30,
    ).length;
    const googleUsersCount = allUsers.filter(
      (u) =>
        u.provider === 'google' ||
        (Array.isArray(u.authProviders) && u.authProviders.includes('google')),
    ).length;
    const phoneUsersCount = allUsers.filter(
      (u) =>
        u.provider === 'phone' ||
        (Array.isArray(u.authProviders) && u.authProviders.includes('phone')) ||
        Boolean(u.phone),
    ).length;
    const verifiedPhonesCount = allUsers.filter(
      (u) => Boolean(u.phone && u.phoneVerified),
    ).length;
    const activeLast7Days = allUsers.filter(
      (u) => u.lastLoginAt && new Date(u.lastLoginAt) >= d7,
    ).length;
    const activeNowCount = allUsers.filter((u) => {
      const act = u.lastActiveAt ?? u.lastLoginAt;
      return act && new Date(act) >= activeCutoff;
    }).length;

    const dailyChart: { date: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const day = new Date(now.getTime() - i * 86400_000);
      const key = day.toISOString().slice(0, 10);
      const count = allUsers.filter(
        (u) =>
          (u.lastLoginAt &&
            new Date(u.lastLoginAt).toISOString().slice(0, 10) === key) ||
          (u.createdAt &&
            new Date(u.createdAt).toISOString().slice(0, 10) === key),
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
      loggedInToday,
      registeredLast7Days,
      loggedInLast7Days,
      registeredLast30Days,
      loggedInLast30Days,
      googleUsersCount,
      phoneUsersCount,
      verifiedPhonesCount,
      activeLast7Days,
      activeNowCount,
      anonymousVisitsTotal: this.anonymousVisitsTotal,
      anonymousVisitsToday: this.anonymousVisitsByDate.get(todayKey) ?? 0,
      dailyChart,
      weeklyChart,
      users: safeUsers,
    };
  }

  private toSafeUser(doc: {
    _id: unknown;
    email?: string;
    emailVerified?: boolean;
    phone?: string;
    phoneVerified?: boolean;
    name: string;
    picture?: string;
    provider?: string;
    authProviders?: string[];
    role?: 'user' | 'admin';
    loginCount?: number;
    lastLoginAt?: Date;
    lastActiveAt?: Date;
    createdAt?: Date;
  }): SafeUser {
    const lastLogin = doc.lastLoginAt ?? new Date();
    const lastActive = doc.lastActiveAt ?? lastLogin;
    const isActive =
      Date.now() - new Date(lastActive).getTime() <= 15 * 60_000;
    return {
      id: String(doc._id),
      email: doc.email ?? '',
      emailVerified: Boolean(doc.emailVerified),
      phone: doc.phone ?? '',
      phoneVerified: Boolean(doc.phoneVerified),
      name: doc.name,
      picture: doc.picture ?? '',
      provider: doc.provider ?? 'google',
      authProviders:
        Array.isArray(doc.authProviders) && doc.authProviders.length > 0
          ? doc.authProviders
          : [doc.provider ?? 'google'],
      role: doc.role ?? 'user',
      loginCount: doc.loginCount ?? 1,
      lastLoginAt: new Date(lastLogin).toISOString(),
      lastActiveAt: new Date(lastActive).toISOString(),
      isActive,
      createdAt: (doc.createdAt ?? new Date()).toISOString(),
    };
  }
}
