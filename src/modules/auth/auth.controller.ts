import type { Request, Response } from 'express';
import {
  UnauthorizedError,
  ValidationError,
} from '../../middleware/error-handler.js';
import {
  clearAuthCookies,
  REFRESH_TOKEN_COOKIE,
  setAuthCookies,
} from './auth.token.js';
import { authService } from './auth.service.js';
import {
  buildOAuthAuthorizationUrl,
  createOAuthState,
  OAUTH_STATE_TTL_SECONDS,
  parseOAuthProvider,
  resolveOAuthProfile,
  sanitizeRedirectTo,
  verifyOAuthState,
} from './auth.oauth.js';
import { sha256 } from '../../utils/crypto.js';

const getClientMeta = (req: Request) => ({
  ...(req.ip ? { ipAddress: req.ip } : {}),
  ...(req.get('user-agent') ? { userAgent: req.get('user-agent')! } : {}),
});

const buildClientOAuthCallbackUrl = (params: URLSearchParams) =>
  `${process.env.CLIENT_URL || 'http://localhost:3000'}/auth/oauth/callback?${params.toString()}`;

const OAUTH_STATE_COOKIE = 'twilight_oauth_state';

const clearOAuthStateCookie = (res: Response) => {
  res.clearCookie(OAUTH_STATE_COOKIE, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });
};

export const authController = {
  signup: async (req: Request, res: Response) => {
    const result = await authService.signup(req.body);
    res.status(201).json(result);
  },

  verifyEmail: async (req: Request, res: Response) => {
    const result = await authService.verifyEmail(String(req.query.token));
    res.json(result);
  },

  resendVerificationEmail: async (req: Request, res: Response) => {
    const result = await authService.resendVerificationEmail(req.body.email);
    res.json(result);
  },

  login: async (req: Request, res: Response) => {
    const result = await authService.login(req.body, getClientMeta(req));
    setAuthCookies(res, result.tokens, result.tokens.autoLogin);
    res.json(result);
  },

  socialLogin: async (req: Request, res: Response) => {
    const result = await authService.socialLogin(req.body, getClientMeta(req));
    setAuthCookies(res, result.tokens, true);
    res.json(result);
  },

  startOAuth: async (req: Request, res: Response) => {
    const provider = parseOAuthProvider(String(req.params.provider).toLowerCase());
    const intent = req.query.intent === 'link' ? 'link' : 'login';
    const redirectTo = sanitizeRedirectTo(req.query.redirectTo);

    if (intent === 'link' && !req.user) {
      throw new UnauthorizedError('SNS 연동에는 로그인이 필요합니다.');
    }

    const state = createOAuthState({
      provider,
      intent,
      redirectTo,
      ...(intent === 'link' && req.user ? { userId: req.user.id } : {}),
    });

    res.cookie(OAUTH_STATE_COOKIE, sha256(state), {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: OAUTH_STATE_TTL_SECONDS * 1000,
    });
    res.redirect(buildOAuthAuthorizationUrl(provider, state));
  },

  completeOAuth: async (req: Request, res: Response) => {
    const provider = parseOAuthProvider(String(req.params.provider).toLowerCase());
    const error = typeof req.query.error === 'string' ? req.query.error : '';
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const stateToken =
      typeof req.query.state === 'string' ? req.query.state : '';

    if (!stateToken) {
      throw new ValidationError('OAuth state 값이 필요합니다.');
    }

    const expectedStateHash = req.cookies?.[OAUTH_STATE_COOKIE];
    if (!expectedStateHash || expectedStateHash !== sha256(stateToken)) {
      clearOAuthStateCookie(res);
      throw new UnauthorizedError('OAuth state 검증에 실패했습니다.');
    }

    const state = verifyOAuthState(stateToken);
    clearOAuthStateCookie(res);

    if (state.provider !== provider) {
      throw new ValidationError('OAuth provider가 일치하지 않습니다.');
    }

    if (error) {
      const params = new URLSearchParams({
        status: 'error',
        message: `${provider.toUpperCase()} 인증이 취소되었거나 실패했습니다.`,
        redirectTo: state.redirectTo,
      });
      res.redirect(buildClientOAuthCallbackUrl(params));
      return;
    }

    if (!code) {
      throw new ValidationError('OAuth 인증 코드가 필요합니다.');
    }

    const profile = await resolveOAuthProfile(provider, code);

    if (state.intent === 'link' && state.userId) {
      if (!req.user || req.user.id !== state.userId) {
        throw new UnauthorizedError('SNS 연동 세션이 만료되었습니다. 다시 시도해 주세요.');
      }

      const result = await authService.linkSocialAccountWithOAuthProfile(
        state.userId,
        profile
      );
      const params = new URLSearchParams({
        status: 'success',
        mode: 'link',
        message: result.message,
        redirectTo: state.redirectTo,
      });
      res.redirect(buildClientOAuthCallbackUrl(params));
      return;
    }

    const result = await authService.socialLoginWithOAuthProfile(
      profile,
      getClientMeta(req)
    );
    setAuthCookies(res, result.tokens, true);
    const params = new URLSearchParams({
      status: 'success',
      mode: 'login',
      redirectTo: result.redirectTo || state.redirectTo,
    });
    res.redirect(buildClientOAuthCallbackUrl(params));
  },

  refresh: async (req: Request, res: Response) => {
    const refreshToken =
      req.body.refreshToken || req.cookies?.[REFRESH_TOKEN_COOKIE];
    if (!refreshToken) {
      throw new ValidationError('리프레시 토큰이 필요합니다.');
    }

    const result = await authService.refresh(refreshToken, getClientMeta(req));
    setAuthCookies(res, result.tokens, result.tokens.autoLogin);
    res.json(result);
  },

  requestPasswordReset: async (req: Request, res: Response) => {
    const result = await authService.requestPasswordReset(req.body.email);
    res.json(result);
  },

  confirmPasswordReset: async (req: Request, res: Response) => {
    const result = await authService.confirmPasswordReset(req.body);
    clearAuthCookies(res);
    res.json(result);
  },

  changePassword: async (req: Request, res: Response) => {
    const result = await authService.changePassword(req.user!.id, req.body);
    clearAuthCookies(res);
    res.json(result);
  },

  logout: async (req: Request, res: Response) => {
    const refreshToken =
      req.body?.refreshToken || req.cookies?.[REFRESH_TOKEN_COOKIE];
    const result = await authService.logout(refreshToken);
    clearAuthCookies(res);
    res.json(result);
  },
};
