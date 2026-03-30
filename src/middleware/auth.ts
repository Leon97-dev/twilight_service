import type { NextFunction, Request, Response } from 'express';
import { Role } from '@prisma/client';
import { UnauthorizedError, ForbiddenError } from './error-handler.js';
import {
  ACCESS_TOKEN_COOKIE,
  verifyAccessToken,
} from '../modules/auth/auth.token.js';
import { authRepository } from '../modules/auth/auth.repository.js';

const resolveBearerOrCookieToken = (req: Request) => {
  const authHeader = req.header('authorization');
  const bearerToken = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7)
    : undefined;
  return req.cookies?.[ACCESS_TOKEN_COOKIE] || bearerToken;
};

const resolveRequestUser = async (req: Request) => {
  const token = resolveBearerOrCookieToken(req);
  if (!token) return null;

  try {
    const payload = verifyAccessToken(token);
    if (payload.type !== 'access') return null;

    const user = await authRepository.findSessionUserById(payload.sub);
    if (!user) return null;
    if (!user.isEmailVerified) return null;
    if (user.status !== 'ACTIVE') return null;
    if ((payload.sessionVersion ?? 0) !== user.sessionVersion) return null;

    return {
      id: user.id,
      role: user.role,
      ...(user.email ? { email: user.email } : {}),
    };
  } catch {
    return null;
  }
};

export const optionalAuth = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  void (async () => {
    const requestUser = await resolveRequestUser(req);
    if (requestUser) {
      req.user = requestUser;
    } else if (process.env.NODE_ENV === 'test') {
      const userId = req.header('x-user-id');
      const role = req.header('x-user-role') as Role | undefined;
      const email = req.header('x-user-email') || undefined;

      if (userId) {
        req.user = {
          id: Number(userId),
          role: role ?? Role.USER,
          ...(email ? { email } : {}),
        };
      }
    } else {
      delete req.user;
    }

    next();
  })().catch(next);
};

export const requireAuth = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  void (async () => {
    if (!req.user) {
      const requestUser = await resolveRequestUser(req);
      if (requestUser) {
        req.user = requestUser;
      }
    }

    if (!req.user) {
      next(new UnauthorizedError('로그인이 필요합니다'));
      return;
    }

    next();
  })().catch(next);
};

export const requireRoles =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError('로그인이 필요합니다'));
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(new ForbiddenError('접근 권한이 없습니다'));
      return;
    }

    next();
  };
