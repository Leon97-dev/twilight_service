import crypto from 'crypto';
import { AuthProvider, type Gender } from '@prisma/client';
import { env } from '../../config/env.js';
import {
  UnauthorizedError,
  ValidationError,
} from '../../middleware/error-handler.js';

type OAuthIntent = 'login' | 'link';

type SupportedOAuthProvider = 'google' | 'naver' | 'kakao';

type OAuthStartContext = {
  provider: SupportedOAuthProvider;
  intent: OAuthIntent;
  redirectTo: string;
  userId?: number;
};

type OAuthProfile = {
  provider: 'GOOGLE' | 'NAVER' | 'KAKAO';
  providerUserId: string;
  email: string;
  name: string;
  birthDate: string | undefined;
  gender: Gender;
};

type OAuthProviderConfig = {
  provider: SupportedOAuthProvider;
  authProvider: AuthProvider;
  clientId: string | undefined;
  clientSecret: string | undefined;
  authorizationEndpoint: string;
  tokenEndpoint: string;
  userInfoEndpoint: string;
  scopes: string[];
};

const OAUTH_STATE_TTL_MS = 1000 * 60 * 10;

export const OAUTH_STATE_TTL_SECONDS = Math.floor(OAUTH_STATE_TTL_MS / 1000);

const oauthConfigs: Record<SupportedOAuthProvider, OAuthProviderConfig> = {
  google: {
    provider: 'google',
    authProvider: AuthProvider.GOOGLE,
    clientId: env.googleClientId,
    clientSecret: env.googleClientSecret,
    authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenEndpoint: 'https://oauth2.googleapis.com/token',
    userInfoEndpoint: 'https://www.googleapis.com/oauth2/v3/userinfo',
    scopes: ['openid', 'email', 'profile'],
  },
  naver: {
    provider: 'naver',
    authProvider: AuthProvider.NAVER,
    clientId: env.naverClientId,
    clientSecret: env.naverClientSecret,
    authorizationEndpoint: 'https://nid.naver.com/oauth2.0/authorize',
    tokenEndpoint: 'https://nid.naver.com/oauth2.0/token',
    userInfoEndpoint: 'https://openapi.naver.com/v1/nid/me',
    scopes: ['name', 'email'],
  },
  kakao: {
    provider: 'kakao',
    authProvider: AuthProvider.KAKAO,
    clientId: env.kakaoClientId,
    clientSecret: env.kakaoClientSecret,
    authorizationEndpoint: 'https://kauth.kakao.com/oauth/authorize',
    tokenEndpoint: 'https://kauth.kakao.com/oauth/token',
    userInfoEndpoint: 'https://kapi.kakao.com/v2/user/me',
    scopes: ['account_email', 'profile_nickname'],
  },
};

const base64Url = (value: string) => Buffer.from(value).toString('base64url');

const parseBase64UrlJson = <T>(value: string): T =>
  JSON.parse(Buffer.from(value, 'base64url').toString('utf8')) as T;

const signState = (payload: OAuthStartContext & { expiresAt: number }) => {
  const body = base64Url(JSON.stringify(payload));
  const signature = crypto
    .createHmac('sha256', env.accessSecret)
    .update(body)
    .digest('base64url');
  return `${body}.${signature}`;
};

export const sanitizeRedirectTo = (value: unknown) => {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\')
  ) {
    return '/';
  }

  return value;
};

export const parseOAuthProvider = (
  value: unknown
): SupportedOAuthProvider => {
  if (value === 'google' || value === 'naver' || value === 'kakao') {
    return value;
  }

  throw new ValidationError('지원하지 않는 OAuth provider입니다.');
};

export const createOAuthState = (context: OAuthStartContext) =>
  signState({
    ...context,
    expiresAt: Date.now() + OAUTH_STATE_TTL_MS,
  });

export const verifyOAuthState = (token: string) => {
  const [body, signature] = token.split('.');
  if (!body || !signature) {
    throw new UnauthorizedError('유효하지 않은 OAuth state입니다.');
  }

  const expectedSignature = crypto
    .createHmac('sha256', env.accessSecret)
    .update(body)
    .digest('base64url');

  if (expectedSignature !== signature) {
    throw new UnauthorizedError('OAuth state 검증에 실패했습니다.');
  }

  const payload = parseBase64UrlJson<OAuthStartContext & { expiresAt: number }>(
    body
  );

  if (payload.expiresAt < Date.now()) {
    throw new UnauthorizedError('만료된 OAuth state입니다.');
  }

  return payload;
};

const buildRedirectUri = (provider: SupportedOAuthProvider) =>
  `${env.baseUrl}/api/auth/oauth/${provider}/callback`;

const getProviderConfig = (provider: SupportedOAuthProvider) => {
  const config = oauthConfigs[provider];
  if (!config.clientId || !config.clientSecret) {
    throw new ValidationError(
      `${provider.toUpperCase()} OAuth 환경 변수가 설정되지 않았습니다.`
    );
  }
  return config;
};

export const buildOAuthAuthorizationUrl = (
  provider: SupportedOAuthProvider,
  state: string
) => {
  const config = getProviderConfig(provider);
  const redirectUri = buildRedirectUri(provider);
  const params = new URLSearchParams({
    client_id: config.clientId!,
    redirect_uri: redirectUri,
    response_type: 'code',
    state,
  });

  if (provider === 'google') {
    params.set('scope', config.scopes.join(' '));
    params.set('access_type', 'offline');
    params.set('prompt', 'consent');
  }

  if (provider === 'kakao') {
    params.set('scope', config.scopes.join(' '));
  }

  return `${config.authorizationEndpoint}?${params.toString()}`;
};

const exchangeAuthorizationCode = async (
  provider: SupportedOAuthProvider,
  code: string
) => {
  const config = getProviderConfig(provider);
  const redirectUri = buildRedirectUri(provider);
  const params = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: config.clientId!,
    client_secret: config.clientSecret!,
    redirect_uri: redirectUri,
    code,
  });

  const response = await fetch(config.tokenEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  if (!response.ok) {
    throw new UnauthorizedError(
      `${provider.toUpperCase()} 토큰 교환에 실패했습니다.`
    );
  }

  const body = (await response.json()) as { access_token?: string };
  if (!body.access_token) {
    throw new UnauthorizedError(
      `${provider.toUpperCase()} 액세스 토큰이 없습니다.`
    );
  }

  return body.access_token;
};

const parseGender = (value: string | undefined | null): Gender => {
  if (!value) return 'NONE';
  const normalized = value.toLowerCase();
  if (normalized === 'male' || normalized === 'm') return 'MALE';
  if (normalized === 'female' || normalized === 'f') return 'FEMALE';
  return 'NONE';
};

const parseBirthDate = (
  birthYear?: string | null,
  birthday?: string | null
) => {
  if (!birthYear || !birthday) return undefined;
  const normalizedBirthday = birthday.replace('-', '');
  if (!/^\d{4}$/.test(birthYear) || !/^\d{4}$/.test(normalizedBirthday)) {
    return undefined;
  }
  return `${birthYear}${normalizedBirthday}`;
};

const fetchOAuthProfile = async (
  provider: SupportedOAuthProvider,
  accessToken: string
): Promise<OAuthProfile> => {
  const config = getProviderConfig(provider);
  const response = await fetch(config.userInfoEndpoint, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new UnauthorizedError(
      `${provider.toUpperCase()} 사용자 정보를 불러오지 못했습니다.`
    );
  }

  if (provider === 'google') {
    const body = (await response.json()) as {
      sub?: string;
      email?: string;
      name?: string;
    };

    if (!body.sub || !body.email) {
      throw new ValidationError('구글 계정 이메일 정보를 확인할 수 없습니다.');
    }

    const email = body.email.toLowerCase();

    return {
      provider: AuthProvider.GOOGLE,
      providerUserId: body.sub,
      email,
      name: body.name || email.split('@')[0] || email,
      birthDate: undefined,
      gender: 'NONE',
    };
  }

  if (provider === 'naver') {
    const body = (await response.json()) as {
      response?: {
        id?: string;
        email?: string;
        name?: string;
        birthyear?: string;
        birthday?: string;
        gender?: string;
      };
    };

    if (!body.response?.id || !body.response.email) {
      throw new ValidationError(
        '네이버 계정 이메일 정보를 확인할 수 없습니다.'
      );
    }

    const email = body.response.email.toLowerCase();
    const birthDate = parseBirthDate(
      body.response.birthyear,
      body.response.birthday
    );

    return {
      provider: AuthProvider.NAVER,
      providerUserId: body.response.id,
      email,
      name: body.response.name || email.split('@')[0] || email,
      birthDate,
      gender: parseGender(body.response.gender),
    };
  }
 
  const body = (await response.json()) as {
    id?: number;
    kakao_account?: {
      email?: string;
      gender?: string;
      birthyear?: string;
      birthday?: string;
      profile?: {
        nickname?: string;
      };
    };
  };

  if (!body.id || !body.kakao_account?.email) {
    throw new ValidationError('카카오 계정 이메일 정보를 확인할 수 없습니다.');
  }

  const email = body.kakao_account.email.toLowerCase();
  const birthDate = parseBirthDate(
    body.kakao_account.birthyear,
    body.kakao_account.birthday
  );

  return {
    provider: AuthProvider.KAKAO,
    providerUserId: String(body.id),
    email,
    name: body.kakao_account.profile?.nickname || email.split('@')[0] || email,
    birthDate,
    gender: parseGender(body.kakao_account.gender),
  };
};

export const resolveOAuthProfile = async (
  provider: SupportedOAuthProvider,
  code: string
) => {
  const accessToken = await exchangeAuthorizationCode(provider, code);
  return fetchOAuthProfile(provider, accessToken);
};

export type { OAuthIntent, OAuthProfile, SupportedOAuthProvider };
