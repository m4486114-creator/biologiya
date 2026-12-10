import {
  BadRequestException,
  ConflictException,
  HttpException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service.js';
import type { EskizSmsService } from './eskiz-sms.service.js';

function createFakeModel<T extends Record<string, any>>(initial: T[] = []) {
  const rows: T[] = [...initial];
  let seq = 1;

  const wrap = (doc: T) => {
    const wrapped: any = Object.assign({}, doc);
    wrapped.save = vi.fn(async () => {
      const clean = { ...wrapped };
      delete clean.save;
      Object.assign(doc, clean);
      const idx = rows.findIndex((r) => r._id === doc._id);
      if (idx >= 0) rows[idx] = doc;
      return wrap(doc);
    });
    return wrapped;
  };

  const matchFilter = (row: T, filter: Record<string, any>): boolean => {
    for (const [k, v] of Object.entries(filter)) {
      if (k === '$or' && Array.isArray(v)) {
        if (!v.some((sub) => matchFilter(row, sub))) return false;
        continue;
      }
      if (k === '_id' && v && typeof v === 'object' && '$ne' in v) {
        if (row._id === v.$ne) return false;
        continue;
      }
      if (v && typeof v === 'object' && '$gte' in v) {
        if (!row[k] || new Date(row[k]).getTime() < new Date(v.$gte).getTime()) {
          return false;
        }
        continue;
      }
      if (row[k] !== v) return false;
    }
    return true;
  };

  return {
    rows,
    findOne: vi.fn((filter: Record<string, any>) => {
      const matches = rows.filter((r) => matchFilter(r, filter));
      const exec = (sorted: T[]) => {
        const first = sorted[0];
        return first ? wrap(first) : null;
      };
      const result: any = Promise.resolve(exec(matches));
      result.sort = (sortSpec: Record<string, number>) => {
        const sorted = [...matches].sort((a, b) => {
          const field = Object.keys(sortSpec)[0] ?? 'createdAt';
          const dir = sortSpec[field] ?? -1;
          const diff =
            (new Date(a[field] ?? 0).getTime() -
              new Date(b[field] ?? 0).getTime()) *
            dir;
          if (diff !== 0) return diff;
          return (rows.indexOf(a) - rows.indexOf(b)) * dir;
        });
        const p: any = Promise.resolve(exec(sorted));
        p.lean = async () => sorted[0] ?? null;
        return p;
      };
      result.lean = async () => matches[0] ?? null;
      return result;
    }),
    findById: vi.fn((id: string) => {
      const found = rows.find((r) => String(r._id) === String(id)) ?? null;
      const p: any = Promise.resolve(found ? wrap(found) : null);
      p.lean = async () => found;
      return p;
    }),
    find: vi.fn(() => {
      const sorted = [...rows].reverse();
      const p: any = Promise.resolve(sorted.map(wrap));
      p.sort = () => ({
        lean: async () => sorted,
      });
      return p;
    }),
    countDocuments: vi.fn(async (filter: Record<string, any>) => {
      return rows.filter((r) => matchFilter(r, filter)).length;
    }),
    updateMany: vi.fn(async (filter: Record<string, any>, update: any) => {
      for (const r of rows) {
        if (matchFilter(r, filter) && update.$set) {
          Object.assign(r, update.$set);
        }
      }
    }),
    create: vi.fn(async (data: Record<string, any>) => {
      const doc = {
        _id: `id_${seq++}`,
        createdAt: new Date(),
        ...data,
      } as unknown as T;
      rows.push(doc);
      return wrap(doc);
    }),
  };
}

describe('AuthService Phone OTP (+998)', () => {
  let userModel: ReturnType<typeof createFakeModel>;
  let otpModel: ReturnType<typeof createFakeModel>;
  let eskizMock: EskizSmsService;
  let service: AuthService;
  let lastSentSms: { phone: string; message: string } | null;

  beforeEach(() => {
    process.env.JWT_SECRET = 'unit-test-secret';
    userModel = createFakeModel();
    otpModel = createFakeModel();
    lastSentSms = null;
    eskizMock = {
      isConfigured: vi.fn(() => true),
      sendSms: vi.fn(async (phone: string, message: string) => {
        lastSentSms = { phone, message };
        return { id: 'sms-1' };
      }),
    } as unknown as EskizSmsService;

    service = new AuthService(
      userModel as any,
      otpModel as any,
      eskizMock,
    );
  });

  it('accepts only +998 Uzbekistan mobile numbers and rejects other country codes', () => {
    expect(service.normalizeUzPhone('+998 90 123-45-67')).toBe('+998901234567');
    expect(() => service.normalizeUzPhone('+79991234567')).toThrow(
      BadRequestException,
    );
    expect(() => service.normalizeUzPhone('+14155550199')).toThrow(
      BadRequestException,
    );
    expect(() => service.normalizeUzPhone('+998121234567')).toThrow(
      BadRequestException,
    );
  });

  it('refuses to fake SMS when Eskiz provider is not configured', async () => {
    (eskizMock.isConfigured as any).mockReturnValue(false);
    await expect(service.sendPhoneOtp('+998901234567')).rejects.toThrow(
      ServiceUnavailableException,
    );
    expect(otpModel.rows).toHaveLength(0);
  });

  it('hashes OTP, enforces 60s resend cooldown, 5-min expiry, max attempts, and one-time use', async () => {
    const res = await service.sendPhoneOtp('+998901234567', '127.0.0.1');
    expect(res.ok).toBe(true);
    expect(res.resendCooldownSeconds).toBe(60);
    expect(lastSentSms).not.toBeNull();

    const codeMatch = lastSentSms!.message.match(/(\d{6})/);
    expect(codeMatch).not.toBeNull();
    const code = codeMatch![1];

    // Stored hashed, not plain text
    expect(otpModel.rows[0].codeHash).not.toBe(code);

    // Immediate resend blocked by 60s cooldown
    await expect(
      service.sendPhoneOtp('+998901234567', '127.0.0.1'),
    ).rejects.toThrow(HttpException);

    // Wrong code increments attempts and rejects
    await expect(
      service.verifyPhoneOtp('+998901234567', '000000'),
    ).rejects.toThrow(UnauthorizedException);
    expect(otpModel.rows[0].attempts).toBe(1);

    // Correct code verifies, creates user, and marks OTP used
    const verified = await service.verifyPhoneOtp('+998901234567', code);
    expect(verified.user.phone).toBe('+998901234567');
    expect(verified.user.phoneVerified).toBe(true);
    expect(verified.user.loginCount).toBe(1);

    // Reuse same code fails
    await expect(
      service.verifyPhoneOtp('+998901234567', code),
    ).rejects.toThrow(BadRequestException);

    // Expired code fails
    otpModel.rows[0].used = false;
    otpModel.rows[0].expiresAt = new Date(Date.now() - 1000);
    await expect(
      service.verifyPhoneOtp('+998901234567', code),
    ).rejects.toThrow(BadRequestException);
  });

  it('deduplicates repeat phone logins, links verified phone to Google user, and updates admin stats', async () => {
    await service.sendPhoneOtp('+998911112233');
    const code1 = lastSentSms!.message.match(/(\d{6})/)![1];
    const first = await service.verifyPhoneOtp('+998911112233', code1);

    // Allow new OTP after cooldown
    otpModel.rows[0].lastSentAt = new Date(Date.now() - 61_000);
    await service.sendPhoneOtp('+998911112233');
    const code2 = lastSentSms!.message.match(/(\d{6})/)![1];
    const second = await service.verifyPhoneOtp('+998911112233', code2);

    expect(second.user.id).toBe(first.user.id);
    expect(second.user.loginCount).toBe(2);

    // Google user linking same phone conflicts
    const gUser = await service.upsertGoogleUser({
      googleId: 'g-1',
      email: 'doc@biologiya.uz',
      name: 'Doctor',
    });
    otpModel.rows[otpModel.rows.length - 1].lastSentAt = new Date(
      Date.now() - 61_000,
    );
    await service.sendPhoneOtp('+998911112233');
    const code3 = lastSentSms!.message.match(/(\d{6})/)![1];
    await expect(
      service.verifyPhoneOtp('+998911112233', code3, gUser.id),
    ).rejects.toThrow(ConflictException);

    const stats = await service.getAdminStats();
    expect(stats.totalUsers).toBe(2);
    expect(stats.phoneUsersCount).toBe(1);
    expect(stats.verifiedPhonesCount).toBe(1);
    expect(stats.googleUsersCount).toBe(1);
  });
});
