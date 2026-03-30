import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

process.env.NODE_ENV = process.env.NODE_ENV || 'development';

const envCandidates = [
  `.env.${process.env.NODE_ENV}.local`,
  `.env.${process.env.NODE_ENV}`,
  '.env.local',
  '.env',
];

for (const envFile of envCandidates) {
  const fullPath = path.resolve(process.cwd(), envFile);
  if (!fs.existsSync(fullPath)) continue;
  dotenv.config({ path: fullPath, override: false });
}

const fallback = (key: keyof NodeJS.ProcessEnv, defaultValue: string) => {
  if (process.env[key]) return process.env[key] as string;

  if (process.env.NODE_ENV !== 'production') {
    console.warn(`[ENV] ${key}가 없어 기본값 ${defaultValue}를 사용합니다.`);
    return defaultValue;
  }

  throw new Error(`환경 변수 ${key} 값이 필요합니다.`);
};

const toNumber = (value: string, key: string) => {
  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    throw new Error(`환경 변수 ${key}는 숫자여야 합니다.`);
  }
  return parsed;
};

const toBoolean = (value: string) => value === 'true';

export const ENV = {
  NODE_ENV: fallback('NODE_ENV', 'development'),
  PORT: fallback('PORT', '3113'),
  DATABASE_URL: fallback(
    'DATABASE_URL',
    'postgresql://postgres:postgres@localhost:5432/twilight'
  ),
  BASE_URL: fallback('BASE_URL', 'http://localhost:3113'),
  CLIENT_URL: fallback('CLIENT_URL', 'http://localhost:3000'),
  FILE_UPLOAD_PATH: fallback('FILE_UPLOAD_PATH', './public/uploads'),
  ACCESS_SECRET: fallback('ACCESS_SECRET', 'change-me-access-secret'),
  REFRESH_SECRET: fallback('REFRESH_SECRET', 'change-me-refresh-secret'),
  ACCESS_EXPIRES_IN: fallback('ACCESS_EXPIRES_IN', '15m'),
  REFRESH_EXPIRES_IN: fallback('REFRESH_EXPIRES_IN', '7d'),
  BCRYPT_SALT_ROUNDS: fallback('BCRYPT_SALT_ROUNDS', '10'),
  JWT_ISSUER: process.env.JWT_ISSUER || '',
  JWT_AUDIENCE: process.env.JWT_AUDIENCE || '',
  DEBUG_MODE: process.env.DEBUG_MODE || 'false',
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
  PRISMA_QUERY_LOG: process.env.PRISMA_QUERY_LOG || 'false',
  EMAIL_FROM: process.env.EMAIL_FROM || '',
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: process.env.SMTP_PORT || '',
  SMTP_SECURE: process.env.SMTP_SECURE || 'false',
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || '',
  NAVER_CLIENT_ID: process.env.NAVER_CLIENT_ID || '',
  NAVER_CLIENT_SECRET: process.env.NAVER_CLIENT_SECRET || '',
  KAKAO_CLIENT_ID: process.env.KAKAO_CLIENT_ID || '',
  KAKAO_CLIENT_SECRET: process.env.KAKAO_CLIENT_SECRET || '',
  PORTONE_STORE_ID: process.env.PORTONE_STORE_ID || '',
  PORTONE_CHANNEL_KEY: process.env.PORTONE_CHANNEL_KEY || '',
  PORTONE_API_SECRET: process.env.PORTONE_API_SECRET || '',
} as const;

export const env = {
  nodeEnv: ENV.NODE_ENV,
  port: toNumber(ENV.PORT, 'PORT'),
  baseUrl: ENV.BASE_URL,
  clientUrl: ENV.CLIENT_URL,
  clientOrigin: ENV.CLIENT_URL,
  fileUploadPath: ENV.FILE_UPLOAD_PATH,
  accessSecret: ENV.ACCESS_SECRET,
  refreshSecret: ENV.REFRESH_SECRET,
  accessExpiresIn: ENV.ACCESS_EXPIRES_IN,
  refreshExpiresIn: ENV.REFRESH_EXPIRES_IN,
  bcryptSaltRounds: toNumber(ENV.BCRYPT_SALT_ROUNDS, 'BCRYPT_SALT_ROUNDS'),
  jwtIssuer: ENV.JWT_ISSUER || undefined,
  jwtAudience: ENV.JWT_AUDIENCE || undefined,
  debugMode: toBoolean(ENV.DEBUG_MODE),
  prismaQueryLog: toBoolean(ENV.PRISMA_QUERY_LOG),
  logLevel: ENV.LOG_LEVEL,
  emailFrom: ENV.EMAIL_FROM || undefined,
  smtpHost: ENV.SMTP_HOST || undefined,
  smtpPort: ENV.SMTP_PORT ? toNumber(ENV.SMTP_PORT, 'SMTP_PORT') : undefined,
  smtpSecure: toBoolean(ENV.SMTP_SECURE),
  smtpUser: ENV.SMTP_USER || undefined,
  smtpPass: ENV.SMTP_PASS || undefined,
  googleClientId: ENV.GOOGLE_CLIENT_ID || undefined,
  googleClientSecret: ENV.GOOGLE_CLIENT_SECRET || undefined,
  naverClientId: ENV.NAVER_CLIENT_ID || undefined,
  naverClientSecret: ENV.NAVER_CLIENT_SECRET || undefined,
  kakaoClientId: ENV.KAKAO_CLIENT_ID || undefined,
  kakaoClientSecret: ENV.KAKAO_CLIENT_SECRET || undefined,
  portoneStoreId: ENV.PORTONE_STORE_ID || undefined,
  portoneChannelKey: ENV.PORTONE_CHANNEL_KEY || undefined,
  portoneApiSecret: ENV.PORTONE_API_SECRET || undefined,
} as const;
