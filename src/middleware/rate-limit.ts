import type { NextFunction, Request, RequestHandler, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { AppError } from '../middleware/error-handler.js';

const createRateLimiter = (options: {
  windowMs: number;
  max: number;
  skipSuccessfulRequests?: boolean;
}) => {
  const config = {
    windowMs: options.windowMs,
    max: options.max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req: Request, _res: Response, next: NextFunction) =>
      next(new AppError('요청이 너무 많아 잠시 후 다시 시도해주세요', 429)),
    ...(options.skipSuccessfulRequests !== undefined
      ? { skipSuccessfulRequests: options.skipSuccessfulRequests }
      : {}),
  };

  return rateLimit(config);
};

export const RateLimiter: RequestHandler = createRateLimiter({
  windowMs: 60 * 1000,
  max: 100,
});

export const AuthLoginRateLimiter: RequestHandler = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skipSuccessfulRequests: true,
});

export const AuthSignupRateLimiter: RequestHandler = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
});

export const AuthEmailRateLimiter: RequestHandler = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
});

export const AuthRefreshRateLimiter: RequestHandler = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 30,
});
