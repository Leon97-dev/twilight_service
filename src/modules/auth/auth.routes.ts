import { Router } from 'express';
import { optionalAuth, requireAuth } from '../../middleware/auth.js';
import {
  AuthEmailRateLimiter,
  AuthLoginRateLimiter,
  AuthRefreshRateLimiter,
  AuthSignupRateLimiter,
  RateLimiter,
} from '../../middleware/rate-limit.js';
import { validate, validateQuery } from '../../middleware/validate.js';
import { authController } from './auth.controller.js';
import {
  changePasswordSchema,
  loginSchema,
  passwordResetConfirmSchema,
  passwordResetRequestSchema,
  refreshTokenSchema,
  resendVerificationEmailSchema,
  signupSchema,
  socialLoginSchema,
  verifyEmailQuerySchema,
} from './auth.validator.js';
import asyncHandler from '../../middleware/async-handler.js';

export const authRouter = Router();

// =============================
// ⭐️ 인증 관련 Route
// =============================
// 1) 회원가입
authRouter.post(
  '/signup',
  AuthSignupRateLimiter,
  validate(signupSchema),
  asyncHandler(authController.signup)
);

// 2) 이메일 인증
authRouter.get(
  '/verify-email',
  validateQuery(verifyEmailQuerySchema),
  asyncHandler(authController.verifyEmail)
);

authRouter.post(
  '/verify-email/resend',
  AuthEmailRateLimiter,
  validate(resendVerificationEmailSchema),
  asyncHandler(authController.resendVerificationEmail)
);

// 3) 로그인
authRouter.post(
  '/login',
  AuthLoginRateLimiter,
  validate(loginSchema),
  asyncHandler(authController.login)
);

// 4) 소셜 로그인
authRouter.get(
  '/oauth/:provider/start',
  optionalAuth,
  asyncHandler(authController.startOAuth)
);

// 5) OAuth 콜백
authRouter.get(
  '/oauth/:provider/callback',
  optionalAuth,
  asyncHandler(authController.completeOAuth)
);

// 6) 소셜 로그인 (모바일)
authRouter.post(
  '/social-login',
  AuthLoginRateLimiter,
  validate(socialLoginSchema),
  asyncHandler(authController.socialLogin)
);

// 7) 토큰 갱신
authRouter.post(
  '/refresh',
  AuthRefreshRateLimiter,
  validate(refreshTokenSchema),
  asyncHandler(authController.refresh)
);

// 8) 비밀번호 재설정 요청
authRouter.post(
  '/password-reset/request',
  AuthEmailRateLimiter,
  validate(passwordResetRequestSchema),
  asyncHandler(authController.requestPasswordReset)
);

// 9) 비밀번호 재설정
authRouter.post(
  '/password-reset/confirm',
  AuthEmailRateLimiter,
  validate(passwordResetConfirmSchema),
  asyncHandler(authController.confirmPasswordReset)
);

// 10) 로그아웃
authRouter.post('/logout', asyncHandler(authController.logout));

// 11) 비밀번호 변경
authRouter.post(
  '/change-password',
  requireAuth,
  validate(changePasswordSchema),
  asyncHandler(authController.changePassword)
);
