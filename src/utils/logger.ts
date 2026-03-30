import { createLogger, format, transports } from 'winston';
import type { TransformableInfo } from 'logform';
import fs from 'fs';
import path from 'path';

const { combine, timestamp, printf, colorize, errors } = format;
const logDir = path.join(process.cwd(), 'logs');

if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

const humanReadableFormat = printf((info: TransformableInfo) => {
  const {
    level,
    message,
    timestamp: ts,
    stack,
    requestId,
    method,
    path,
    user,
    code,
    ...meta
  } = info as TransformableInfo & {
    timestamp?: string;
    stack?: string;
    requestId?: string;
    method?: string;
    path?: string;
    user?: string;
    code?: string;
  };

  const contextParts = [
    requestId ? `req=${requestId}` : '',
    method ? method : '',
    path ? path : '',
    user ? `user=${user}` : '',
    code ? `code=${code}` : '',
  ].filter(Boolean);

  const context = contextParts.length > 0 ? ` [${contextParts.join(' ')}]` : '';
  const extraMeta =
    Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
  const base = `[${ts ?? ''}] ${level}:${context} ${String(message)}${extraMeta}`;

  return stack ? `${base}\n${stack}` : base;
});

// 1) 개발/운영 공용 로거 (레벨은 환경변수로 제어)
export const logger = createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(errors({ stack: true })),
  transports: [
    new transports.Console({
      format: combine(
        colorize({ all: true }),
        timestamp(),
        errors({ stack: true }),
        humanReadableFormat
      ),
    }),
    new transports.File({
      filename: path.join(logDir, 'app.log'),
      level: process.env.LOG_LEVEL || 'info',
      format: combine(
        timestamp(),
        errors({ stack: true }),
        humanReadableFormat
      ),
    }),
  ],
});
