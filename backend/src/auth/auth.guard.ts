import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthService, SessionPayload } from './auth.service.js';

export interface AuthenticatedRequest extends Request {
  sessionUser?: SessionPayload;
}

export function extractTokenFromRequest(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    for (const part of cookieHeader.split(';')) {
      const [k, ...rest] = part.trim().split('=');
      if (k === 'biologiya_session') {
        return decodeURIComponent(rest.join('='));
      }
    }
  }
  return null;
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = extractTokenFromRequest(req);
    if (!token) {
      throw new UnauthorizedException('Authentication required.');
    }
    const payload = this.authService.verifySessionToken(token);
    if (!payload) {
      throw new UnauthorizedException('Invalid or expired session.');
    }
    req.sessionUser = payload;
    return true;
  }
}

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = extractTokenFromRequest(req);
    if (!token) {
      throw new UnauthorizedException('Authentication required.');
    }
    const payload = this.authService.verifySessionToken(token);
    if (!payload) {
      throw new UnauthorizedException('Invalid or expired session.');
    }
    if (payload.role !== 'admin') {
      throw new ForbiddenException('Administrator privileges required.');
    }
    req.sessionUser = payload;
    return true;
  }
}

