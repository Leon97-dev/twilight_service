import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { UserStatus, type Gender, type Role } from '@prisma/client';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../../middleware/error-handler.js';
import { env } from '../../config/env.js';
import { authRepository, type AuthUser } from './auth.repository.js';
import type { OAuthProfile } from './auth.oauth.js';
import { userRepository } from '../user/user.repository.js';
import { toPublicUser } from '../user/user.mapper.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from './auth.token.js';
import { authMailService } from './auth.mail.js';
import { makeResetCode, sha256 } from '../../utils/crypto.js';
import { parseJwtExpiryToDate } from '../../utils/token.js';
import type {
  ChangePasswordInput,
  LoginInput,
  PasswordResetConfirmInput,
  SignupInput,
  SocialLoginInput,
} from './auth.validator.js';

const PASSWORD_RESET_TTL_MS = 1000 * 60 * 10;
const EMAIL_VERIFICATION_TTL_MS = 1000 * 60 * 60 * 24;

type ClientMeta = {
  ipAddress?: string;
  userAgent?: string;
};

const ensureUserStatus = (status: UserStatus) => {
  if (status === UserStatus.SUSPENDED) {
    throw new ForbiddenError('정지된 계정입니다.');
  }

  if (status === UserStatus.WITHDRAWN) {
    throw new ForbiddenError('탈퇴한 계정입니다.');
  }
};

const cleanMeta = (meta: ClientMeta): ClientMeta => ({
  ...(meta.ipAddress ? { ipAddress: meta.ipAddress } : {}),
  ...(meta.userAgent ? { userAgent: meta.userAgent } : {}),
});

const ensureEmailVerified = (user: AuthUser) => {
  if (!user.isEmailVerified) {
    throw new ForbiddenError('이메일 인증 후 로그인할 수 있습니다.');
  }
};

const issueEmailVerification = async (user: AuthUser) => {
  const token = crypto.randomBytes(32).toString('hex');
  await authRepository.createEmailVerificationToken(
    user.id,
    sha256(token),
    new Date(Date.now() + EMAIL_VERIFICATION_TTL_MS)
  );

  return authMailService.sendVerificationEmail({
    to: user.email,
    name: user.name,
    verificationUrl: `${env.baseUrl}/api/auth/verify-email?token=${encodeURIComponent(token)}`,
  });
};

const issueSession = async (
  user: AuthUser,
  autoLogin: boolean,
  meta: ClientMeta,
  message: string,
  options?: {
    saveId?: boolean;
    autoLogin?: boolean;
  }
) => {
  const normalizedUser = (await authRepository.ensureReferralCodeFormat(user.id)) ?? user;

  const tokenPayload: { sub: number; email: string; role: Role } = {
    sub: normalizedUser.id,
    email: normalizedUser.email,
    role: normalizedUser.role,
  };

  const accessToken = signAccessToken({
    ...tokenPayload,
    sessionVersion: normalizedUser.sessionVersion,
  });
  const refreshToken = signRefreshToken({
    ...tokenPayload,
    sessionVersion: normalizedUser.sessionVersion,
  });

  await authRepository.createRefreshToken(
    normalizedUser.id,
    sha256(refreshToken),
    parseJwtExpiryToDate(refreshToken),
    {
      autoLogin,
      ...cleanMeta(meta),
    }
  );

  return {
    message,
    redirectTo: '/',
    tokens: {
      accessToken,
      refreshToken,
      autoLogin,
    },
    preferences: {
      saveId: options?.saveId ?? false,
      autoLogin: options?.autoLogin ?? autoLogin,
    },
    user: toPublicUser(normalizedUser),
  };
};

export const authService = {
  async signup(input: SignupInput) {
    const existingUser = await authRepository.findUserByEmail(input.email);
    if (existingUser) {
      throw new ConflictError('이미 등록된 이메일입니다.');
    }

    if (input.referralCode) {
      const referrer = await authRepository.findUserByReferralCode(input.referralCode);
      if (!referrer) {
        throw new ValidationError('유효하지 않은 추천코드입니다.');
      }
    }

    const passwordHash = await bcrypt.hash(input.password, env.bcryptSaltRounds);
    const user = await authRepository.createLocalUser({
      email: input.email,
      passwordHash,
      name: input.name,
      birthDate: new Date(input.birthDate),
      gender: input.gender as Gender,
      marketingConsent: input.marketingConsent,
      privacyConsent: input.privacyConsent,
      ...(input.referralCode ? { referralCode: input.referralCode } : {}),
    });
    const delivery = await issueEmailVerification(user);

    return {
      message: '회원가입이 완료되었습니다. 이메일 인증 후 로그인해 주세요.',
      redirectTo: '/login',
      user: toPublicUser(user),
      ...(delivery.delivered ? {} : { emailPreview: delivery.preview }),
    };
  },

  async verifyEmail(token: string) {
    const usedToken = await authRepository.useEmailVerificationToken(sha256(token));
    if (!usedToken) {
      throw new NotFoundError('유효한 이메일 인증 토큰을 찾을 수 없습니다.');
    }

    const verifiedUser =
      usedToken.user.status === UserStatus.PENDING_VERIFICATION
        ? await authRepository.activateVerifiedUser(usedToken.userId)
        : await authRepository.markUserEmailVerified(usedToken.userId);
    const user = (await authRepository.ensureReferralCodeFormat(verifiedUser.id)) ?? verifiedUser;

    return {
      message: '이메일 인증이 완료되었습니다.',
      redirectTo: '/login',
      user: toPublicUser(user),
    };
  },

  async login(input: LoginInput, meta: ClientMeta) {
    const user = await authRepository.findUserByEmail(input.email);
    if (!user?.passwordHash) {
      throw new UnauthorizedError('이메일 또는 비밀번호가 일치하지 않습니다.');
    }

    ensureUserStatus(user.status);
    ensureEmailVerified(user);

    const matched = await bcrypt.compare(input.password, user.passwordHash);
    if (!matched) {
      throw new UnauthorizedError('이메일 또는 비밀번호가 일치하지 않습니다.');
    }

    const refreshedUser = await authRepository.updateLastLogin(user.id);

    return issueSession(refreshedUser, input.autoLogin, cleanMeta(meta), '로그인에 성공했습니다.', {
      saveId: input.saveId,
      autoLogin: input.autoLogin,
    });
  },

  async socialLogin(input: SocialLoginInput, meta: ClientMeta) {
    const user = await authRepository.upsertSocialUser({
      provider: input.provider,
      providerUserId: input.providerUserId,
      email: input.email,
      name: input.name,
      birthDate: new Date(input.birthDate ?? '1990-01-01'),
      gender: input.gender as Gender,
      marketingConsent: input.marketingConsent,
      privacyConsent: input.privacyConsent,
    });

    const refreshedUser = await authRepository.updateLastLogin(user.id);
    return issueSession(
      refreshedUser,
      true,
      cleanMeta(meta),
      `${input.provider} 소셜 로그인에 성공했습니다.`
    );
  },

  async socialLoginWithOAuthProfile(input: OAuthProfile, meta: ClientMeta) {
    return authService.socialLogin(
      {
        provider: input.provider,
        providerUserId: input.providerUserId,
        email: input.email,
        name: input.name,
        ...(input.birthDate ? { birthDate: input.birthDate } : {}),
        gender: input.gender,
        marketingConsent: false,
        privacyConsent: true,
      },
      meta
    );
  },

  async linkSocialAccountWithOAuthProfile(userId: number, input: OAuthProfile) {
    const updatedUser = await userRepository.linkSocialAccountWithProfile(
      userId,
      input.provider,
      input.providerUserId,
      input.email
    );

    return {
      message: `${input.provider} 연동이 완료되었습니다.`,
      user: toPublicUser(updatedUser),
    };
  },

  async refresh(refreshToken: string, meta: ClientMeta) {
    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw new UnauthorizedError('유효하지 않은 리프레시 토큰입니다.');
    }

    if (payload.type !== 'refresh') {
      throw new UnauthorizedError('유효하지 않은 리프레시 토큰입니다.');
    }

    const session = await authRepository.findRefreshToken(sha256(refreshToken));
    if (!session) {
      throw new UnauthorizedError('만료되었거나 로그아웃된 리프레시 토큰입니다.');
    }

    if ((payload.sessionVersion ?? 0) !== session.user.sessionVersion) {
      await authRepository.revokeRefreshToken(sha256(refreshToken));
      throw new UnauthorizedError('이전 세션의 리프레시 토큰입니다. 다시 로그인해 주세요.');
    }

    ensureUserStatus(session.user.status);
    ensureEmailVerified(session.user);
    await authRepository.revokeRefreshToken(sha256(refreshToken));

    const user = await authRepository.updateLastLogin(session.user.id);
    return issueSession(user, session.autoLogin, cleanMeta(meta), '토큰이 재발급되었습니다.');
  },

  async requestPasswordReset(email: string) {
    const user = await authRepository.findUserByEmail(email);
    if (!user || !user.passwordHash) {
      return { message: '비밀번호 재설정 코드가 이메일로 발송되었습니다.' };
    }

    const code = makeResetCode();
    await authRepository.createPasswordResetToken(
      user.id,
      sha256(code),
      new Date(Date.now() + PASSWORD_RESET_TTL_MS)
    );
    const delivery = await authMailService.sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      code,
    });

    return {
      message: '비밀번호 재설정 코드가 이메일로 발송되었습니다.',
      ...(delivery.delivered
        ? {}
        : {
            emailPreview: {
              to: user.email,
              code,
            },
          }),
    };
  },

  async resendVerificationEmail(email: string) {
    const user = await authRepository.findUserByEmail(email);
    if (!user || !user.passwordHash) {
      return {
        message: '인증 메일이 재발송되었습니다. 메일함을 확인해 주세요.',
      };
    }

    if (user.isEmailVerified) {
      return {
        message: '이미 이메일 인증이 완료된 계정입니다.',
      };
    }

    const delivery = await issueEmailVerification(user);
    return {
      message: '인증 메일이 재발송되었습니다. 메일함을 확인해 주세요.',
      ...(delivery.delivered ? {} : { emailPreview: delivery.preview }),
    };
  },

  async confirmPasswordReset(input: PasswordResetConfirmInput) {
    const user = await authRepository.findUserByEmail(input.email);
    if (!user || !user.passwordHash) {
      throw new NotFoundError('등록된 이메일을 찾을 수 없습니다.');
    }

    const token = await authRepository.usePasswordResetToken(user.id, sha256(input.code));
    if (!token) {
      throw new ValidationError('유효한 비밀번호 재설정 코드를 찾을 수 없습니다.');
    }

    const samePassword = await bcrypt.compare(input.newPassword, user.passwordHash);
    if (samePassword) {
      throw new ValidationError('새 비밀번호는 기존 비밀번호와 달라야 합니다.');
    }

    const passwordHash = await bcrypt.hash(input.newPassword, env.bcryptSaltRounds);
    await authRepository.updatePassword(user.id, passwordHash);
    await authRepository.revokeAllRefreshTokensForUser(user.id);

    return {
      message: '비밀번호가 재설정되었습니다.',
      redirectTo: '/login',
    };
  },

  async changePassword(userId: number, input: ChangePasswordInput) {
    const user = await authRepository.findUserById(userId);
    if (!user || !user.passwordHash) {
      throw new NotFoundError('사용자를 찾을 수 없습니다.');
    }

    const currentMatches = await bcrypt.compare(input.currentPassword, user.passwordHash);
    if (!currentMatches) {
      throw new UnauthorizedError('현재 비밀번호가 일치하지 않습니다.');
    }

    const samePassword = await bcrypt.compare(input.newPassword, user.passwordHash);
    if (samePassword) {
      throw new ValidationError('새 비밀번호는 기존 비밀번호와 달라야 합니다.');
    }

    const passwordHash = await bcrypt.hash(input.newPassword, env.bcryptSaltRounds);
    await authRepository.updatePassword(userId, passwordHash);
    await authRepository.revokeAllRefreshTokensForUser(userId);

    return {
      message: '비밀번호가 변경되었습니다.',
      emailPreview: {
        to: user.email,
      },
    };
  },

  async logout(refreshToken?: string) {
    if (refreshToken) {
      await authRepository.revokeRefreshToken(sha256(refreshToken));
    }

    return {
      message: '로그아웃되었습니다.',
      redirectTo: '/login',
    };
  },

  verifyAccessToken(token: string) {
    const payload = verifyAccessToken(token);
    if (payload.type !== 'access') {
      throw new UnauthorizedError('유효하지 않은 액세스 토큰입니다.');
    }
    return payload;
  },
};
