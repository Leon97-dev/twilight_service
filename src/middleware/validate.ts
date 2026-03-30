import type { NextFunction, Request, Response } from 'express';
import { ZodError, type ZodTypeAny } from 'zod';
import { ValidationError } from './error-handler.js';

type Target = 'body' | 'query' | 'params';

const parseTarget = (req: Request, target: Target) => {
  if (target === 'body') return req.body;
  if (target === 'params') return req.params;
  return req.query;
};

export const validate =
  <T extends ZodTypeAny>(schema: T, target: Target = 'body') =>
  (req: Request, _res: Response, next: NextFunction) => {
    try {
      const parsed = schema.parse(parseTarget(req, target));

      if (target === 'body') req.body = parsed;
      if (target === 'query') {
        const currentQuery = req.query as Record<string, unknown>;
        for (const key of Object.keys(currentQuery)) {
          delete currentQuery[key];
        }
        Object.assign(currentQuery, parsed as Record<string, unknown>);
      }
      if (target === 'params') {
        const currentParams = req.params as Record<string, string>;
        for (const key of Object.keys(currentParams)) {
          delete currentParams[key];
        }
        Object.assign(currentParams, parsed as Record<string, string>);
      }

      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const firstIssue = error.issues[0];
        next(new ValidationError(firstIssue?.message ?? '잘못된 요청입니다', firstIssue?.path.join('.') || null));
        return;
      }
      next(error);
    }
  };

export const validateQuery = <T extends ZodTypeAny>(schema: T) =>
  validate(schema, 'query');

export const validateParams = <T extends ZodTypeAny>(schema: T) =>
  validate(schema, 'params');
