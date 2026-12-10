import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AdminGuard, extractTokenFromRequest } from './auth.guard.js';
import { AuthService } from './auth.service.js';

@Controller('api')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private getFrontendOrigin(req: Request): string {
    if (process.env.FRONTEND_URL) return process.env.FRONTEND_URL;
    const host = req.get('host') ?? '';
    if (host.includes('localhost') || host.includes('127.0.0.1')) {
      return 'http://localhost:3000';
    }
    return 'https://biologiya-web.vercel.app';
  }

  private getCallbackUrl(req: Request): string {
    const proto = req.headers['x-forwarded-proto'] ?? req.protocol ?? 'https';
    const host = req.get('host') ?? 'biologiya-api.vercel.app';
    return `${String(proto).split(',')[0]}://${host}/api/auth/google/callback`;
  }

  private getClientIp(req: Request): string {
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim()) {
      return forwarded.split(',')[0].trim();
    }
    return req.ip ?? '';
  }

  @Get('auth/status')
  getStatus() {
    return {
      googleConfigured: this.authService.isGoogleConfigured(),
      smsConfigured: this.authService.isSmsConfigured(),
    };
  }

  @Post('auth/phone/send-otp')
  @HttpCode(200)
  sendPhoneOtp(@Body() body: { phone?: string }, @Req() req: Request) {
    return this.authService.sendPhoneOtp(
      body?.phone ?? '',
      this.getClientIp(req),
    );
  }

  @Post('auth/phone/verify-otp')
  @HttpCode(200)
  async verifyPhoneOtp(
    @Body() body: { phone?: string; code?: string },
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const existingToken = extractTokenFromRequest(req);
    const existingPayload = existingToken
      ? this.authService.verifySessionToken(existingToken)
      : null;

    const { token, user } = await this.authService.verifyPhoneOtp(
      body?.phone ?? '',
      body?.code ?? '',
      existingPayload?.sub,
    );

    res.cookie('biologiya_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    });

    return res.json({ token, user });
  }

  @Get('auth/google')
  loginWithGoogle(
    @Req() req: Request,
    @Res() res: Response,
    @Query('next') nextPath?: string,
  ) {
    if (!this.authService.isGoogleConfigured()) {
      const origin = this.getFrontendOrigin(req);
      return res.redirect(`${origin}/?auth_error=not_configured`);
    }
    const callbackUrl = this.getCallbackUrl(req);
    const state = Buffer.from(nextPath || '/').toString('base64url');
    const url = this.authService.getGoogleAuthUrl(callbackUrl, state);
    return res.redirect(url);
  }

  @Post('auth/google/id-token')
  @HttpCode(200)
  async loginWithGoogleIdToken(
    @Body() body: { credential?: string },
    @Res() res: Response,
  ) {
    const { token, user } = await this.authService.loginWithGoogleIdToken(
      body?.credential ?? '',
    );
    res.cookie('biologiya_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    });
    return res.json({ token, user });
  }

  @Get('auth/google/callback')
  async googleCallback(
    @Req() req: Request,
    @Res() res: Response,
    @Query('code') code?: string,
    @Query('state') state?: string,
  ) {
    const origin = this.getFrontendOrigin(req);
    if (!code) {
      return res.redirect(`${origin}/?auth_error=missing_code`);
    }
    try {
      const callbackUrl = this.getCallbackUrl(req);
      const { token } = await this.authService.exchangeGoogleCode(
        code,
        callbackUrl,
      );
      res.cookie('biologiya_session', token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: '/',
      });
      const nextPath = state
        ? Buffer.from(state, 'base64url').toString('utf8')
        : '/';
      const safePath = nextPath.startsWith('/') ? nextPath : '/';
      return res.redirect(`${origin}${safePath}#session=${token}`);
    } catch {
      return res.redirect(`${origin}/?auth_error=oauth_failed`);
    }
  }

  @Get('auth/me')
  async me(@Req() req: Request) {
    const token = extractTokenFromRequest(req);
    if (!token) return { user: null };
    const payload = this.authService.verifySessionToken(token);
    if (!payload) return { user: null };
    const user = await this.authService.findSafeUserById(payload.sub);
    return { user };
  }

  @Post('auth/logout')
  logout(@Res() res: Response) {
    res.clearCookie('biologiya_session', { path: '/' });
    return res.json({ ok: true });
  }

  @UseGuards(AdminGuard)
  @Get('admin/stats')
  getAdminStats() {
    return this.authService.getAdminStats();
  }
}
