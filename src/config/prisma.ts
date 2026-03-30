import './env.js';
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger.js';

const prisma = new PrismaClient({
  log:
    process.env.DEBUG_MODE === 'true'
      ? [
          { emit: 'event', level: 'query' },
          { emit: 'event', level: 'info' },
          { emit: 'event', level: 'warn' },
          { emit: 'event', level: 'error' },
        ]
      : [{ emit: 'event', level: 'error' }],
});

const logQueries =
  process.env.DEBUG_MODE === 'true' || process.env.PRISMA_QUERY_LOG === 'true';

if (logQueries) {
  prisma.$on('query', (e: { query: string; params: string; duration: number }) => {
    logger.info('PRISMA QUERY', {
      query: e.query,
      params: e.params,
      duration: e.duration,
    });
  });
}

prisma.$on('info', (e: { message: string }) => {
  logger.info('PRISMA INFO', { message: e.message });
});

prisma.$on('warn', (e: { message: string }) => {
  logger.warn('PRISMA WARN', { message: e.message });
});

prisma.$on('error', (e: { message: string }) => {
  logger.error('PRISMA ERROR', { message: e.message });
});

export default prisma;
