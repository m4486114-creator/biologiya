import {
  BadGatewayException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';

interface EskizLoginResponse {
  message?: string;
  data?: {
    token?: string;
  };
}

interface EskizSendResponse {
  id?: string;
  status?: string;
  message?: string;
}

@Injectable()
export class EskizSmsService {
  private cachedToken: string | null = null;
  private tokenFetchedAt = 0;

  isConfigured(): boolean {
    return Boolean(
      process.env.ESKIZ_EMAIL?.trim() && process.env.ESKIZ_PASSWORD?.trim(),
    );
  }

  private async login(forceRefresh = false): Promise<string> {
    const email = process.env.ESKIZ_EMAIL?.trim();
    const password = process.env.ESKIZ_PASSWORD?.trim();
    if (!email || !password) {
      throw new ServiceUnavailableException(
        'SMS provayder sozlanmagan (ESKIZ_EMAIL / ESKIZ_PASSWORD mavjud emas).',
      );
    }

    // Eskiz Bearer token is valid for 30 days; refresh every 20 days
    const twentyDaysMs = 20 * 24 * 60 * 60 * 1000;
    if (
      !forceRefresh &&
      this.cachedToken &&
      Date.now() - this.tokenFetchedAt < twentyDaysMs
    ) {
      return this.cachedToken;
    }

    const form = new FormData();
    form.append('email', email);
    form.append('password', password);

    const res = await fetch('https://notify.eskiz.uz/api/auth/login', {
      method: 'POST',
      body: form,
    });

    if (!res.ok) {
      throw new BadGatewayException(
        `Eskiz SMS autentifikatsiya xatosi (${res.status}).`,
      );
    }

    const data = (await res.json()) as EskizLoginResponse;
    const token = data?.data?.token;
    if (!token) {
      throw new BadGatewayException('Eskiz SMS token olinmadi.');
    }

    this.cachedToken = token;
    this.tokenFetchedAt = Date.now();
    return token;
  }

  async sendSms(phoneWithPlus: string, message: string): Promise<{ id?: string }> {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException(
        'SMS provayder sozlanmagan. Iltimos, Vercel muhitida ESKIZ_EMAIL va ESKIZ_PASSWORD ni sozlang.',
      );
    }

    const mobilePhone = phoneWithPlus.replace(/^\+/, '');
    const from = process.env.ESKIZ_FROM?.trim() || '4546';
    const callbackUrl = process.env.ESKIZ_CALLBACK_URL?.trim();

    const attemptSend = async (token: string) => {
      const form = new FormData();
      form.append('mobile_phone', mobilePhone);
      form.append('message', message);
      form.append('from', from);
      if (callbackUrl) {
        form.append('callback_url', callbackUrl);
      }
      return fetch('https://notify.eskiz.uz/api/message/sms/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: form,
      });
    };

    let token = await this.login(false);
    let res = await attemptSend(token);

    if (res.status === 401) {
      token = await this.login(true);
      res = await attemptSend(token);
    }

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new BadGatewayException(
        `Eskiz SMS yuborishda xatolik (${res.status}): ${errText.slice(0, 180)}`,
      );
    }

    const body = (await res.json().catch(() => ({}))) as EskizSendResponse;
    return { id: body.id };
  }
}

