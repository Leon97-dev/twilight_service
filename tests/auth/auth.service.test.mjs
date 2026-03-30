import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { Role, UserStatus } from '@prisma/client';
import { authService } from '../../dist/modules/auth/auth.service.js';
import { authRepository } from '../../dist/modules/auth/auth.repository.js';
import { signRefreshToken } from '../../dist/modules/auth/auth.token.js';

const repo = authRepository;

const originalRepository = {
  useEmailVerificationToken: repo.useEmailVerificationToken,
  activateVerifiedUser: repo.activateVerifiedUser,
  markUserEmailVerified: repo.markUserEmailVerified,
  ensureReferralCodeFormat: repo.ensureReferralCodeFormat,
  findRefreshToken: repo.findRefreshToken,
  revokeRefreshToken: repo.revokeRefreshToken,
};

afterEach(() => {
  repo.useEmailVerificationToken = originalRepository.useEmailVerificationToken;
  repo.activateVerifiedUser = originalRepository.activateVerifiedUser;
  repo.markUserEmailVerified = originalRepository.markUserEmailVerified;
  repo.ensureReferralCodeFormat = originalRepository.ensureReferralCodeFormat;
  repo.findRefreshToken = originalRepository.findRefreshToken;
  repo.revokeRefreshToken = originalRepository.revokeRefreshToken;
});

const createAuthUser = (overrides = {}) => ({
  id: 1,
  email: 'reader@example.com',
  passwordHash: 'hashed-password',
  name: 'Reader',
  nickName: '독자123456',
  birthDate: new Date('1990-01-01'),
  gender: 'NONE',
  role: Role.USER,
  sessionVersion: 0,
  status: UserStatus.ACTIVE,
  bio: null,
  profileImageUrl: null,
  profileImageAssetId: null,
  identityVerifiedAt: null,
  adultVerifiedAt: null,
  marketingConsent: false,
  privacyConsent: true,
  isEmailVerified: true,
  emailVerifiedAt: new Date(),
  referralCode: 'ABCDE',
  referredById: null,
  referralBenefitGranted: false,
  chargedMoney: 0,
  freeMoney: 0,
  novelUpdateNotificationEnabled: true,
  lastLoginAt: null,
  readCount: 0,
  visitCount: 0,
  favoriteGenres: [],
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null,
  anonymizedAt: null,
  socialAccounts: [],
  profileImageAsset: null,
  _count: {
    novelLikes: 0,
    chapterLikes: 0,
  },
  ...overrides,
});

test('verifyEmail activates only pending-verification users', async () => {
  let activated = false;
  let marked = false;

  repo.useEmailVerificationToken = async () => ({
    id: 1,
    userId: 1,
    tokenHash: 'hash',
    expiresAt: new Date(),
    consumedAt: new Date(),
    createdAt: new Date(),
    user: createAuthUser({
      status: UserStatus.PENDING_VERIFICATION,
      isEmailVerified: false,
    }),
  });
  repo.activateVerifiedUser = async () => {
    activated = true;
    return createAuthUser();
  };
  repo.markUserEmailVerified = async () => {
    marked = true;
    return createAuthUser();
  };
  repo.ensureReferralCodeFormat = async () => null;

  const result = await authService.verifyEmail('token');

  assert.equal(result.message, '이메일 인증이 완료되었습니다.');
  assert.equal(activated, true);
  assert.equal(marked, false);
});

test('verifyEmail does not reactivate suspended users', async () => {
  let activated = false;
  let marked = false;

  repo.useEmailVerificationToken = async () => ({
    id: 1,
    userId: 1,
    tokenHash: 'hash',
    expiresAt: new Date(),
    consumedAt: new Date(),
    createdAt: new Date(),
    user: createAuthUser({
      status: UserStatus.SUSPENDED,
      isEmailVerified: false,
    }),
  });
  repo.activateVerifiedUser = async () => {
    activated = true;
    return createAuthUser();
  };
  repo.markUserEmailVerified = async () => {
    marked = true;
    return createAuthUser({ status: UserStatus.SUSPENDED });
  };
  repo.ensureReferralCodeFormat = async () => null;

  await authService.verifyEmail('token');

  assert.equal(activated, false);
  assert.equal(marked, true);
});

test('refresh rejects tokens from an older sessionVersion', async () => {
  const refreshToken = signRefreshToken({
    sub: 1,
    email: 'reader@example.com',
    role: Role.USER,
    sessionVersion: 0,
  });

  let revoked = false;
  repo.findRefreshToken = async () => ({
    id: 1,
    userId: 1,
    tokenHash: 'hash',
    userAgent: null,
    ipAddress: null,
    autoLogin: false,
    expiresAt: new Date(Date.now() + 60_000),
    lastUsedAt: null,
    revokedAt: null,
    createdAt: new Date(),
    user: createAuthUser({ sessionVersion: 1 }),
  });
  repo.revokeRefreshToken = async () => {
    revoked = true;
    return { count: 1 };
  };

  await assert.rejects(
    () => authService.refresh(refreshToken, {}),
    /이전 세션의 리프레시 토큰/
  );
  assert.equal(revoked, true);
});
