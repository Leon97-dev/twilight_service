import jwt, { type SignOptions, type VerifyOptions } from 'jsonwebtoken';
import ms, { type StringValue } from 'ms';
import type { Response } from 'express';
import { Role } from '@prisma/client';
import { env } from '../../config/env.js';

export const ACCESS_TOKEN_COOKIE = 'twilight_access_token';
export const REFRESH_TOKEN_COOKIE = 'twilight_refresh_token';

export interface AuthTokenPayload {
  sub: number;
  email: string;
  role: Role;
  sessionVersion?: number;
  type: 'access' | 'refresh';
}

const buildSignOptions = (expiresIn: string): SignOptions => {
  const options: SignOptions = {
    expiresIn: expiresIn as NonNullable<SignOptions['expiresIn']>,
  };

  if (env.jwtIssuer) options.issuer = env.jwtIssuer;
  if (env.jwtAudience) options.audience = env.jwtAudience;

  return options;
};

const buildVerifyOptions = (): VerifyOptions => {
  const options: VerifyOptions = {};

  if (env.jwtIssuer) options.issuer = env.jwtIssuer;
  if (env.jwtAudience) options.audience = env.jwtAudience;

  return options;
};

export const signAccessToken = (payload: Omit<AuthTokenPayload, 'type'>) =>
  jwt.sign(
    { ...payload, type: 'access' },
    env.accessSecret,
    buildSignOptions(env.accessExpiresIn)
  );

export const signRefreshToken = (payload: Omit<AuthTokenPayload, 'type'>) =>
  jwt.sign(
    { ...payload, type: 'refresh' },
    env.refreshSecret,
    buildSignOptions(env.refreshExpiresIn)
  );

export const verifyAccessToken = (token: string) =>
  jwt.verify(
    token,
    env.accessSecret,
    buildVerifyOptions()
  ) as unknown as AuthTokenPayload;

export const verifyRefreshToken = (token: string) =>
  jwt.verify(
    token,
    env.refreshSecret,
    buildVerifyOptions()
  ) as unknown as AuthTokenPayload;

export const clearAuthCookies = (res: Response) => {
  const sharedCookieOptions = {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: env.nodeEnv === 'production',
    path: '/',
  };

  res.clearCookie(ACCESS_TOKEN_COOKIE, sharedCookieOptions);
  res.clearCookie(REFRESH_TOKEN_COOKIE, sharedCookieOptions);
};

const durationToMs = (value: string) => ms(value as StringValue);

export const setAuthCookies = (
  res: Response,
  tokens: { accessToken: string; refreshToken: string },
  autoLogin: boolean
) => {
  const sharedCookieOptions = {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: env.nodeEnv === 'production',
    path: '/',
  };

  res.cookie(ACCESS_TOKEN_COOKIE, tokens.accessToken, {
    ...sharedCookieOptions,
    maxAge: durationToMs(env.accessExpiresIn),
  });
  res.cookie(REFRESH_TOKEN_COOKIE, tokens.refreshToken, {
    ...sharedCookieOptions,
    maxAge: autoLogin ? durationToMs(env.refreshExpiresIn) : undefined,
  });
};
