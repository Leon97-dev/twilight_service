import type { Express } from 'express';
import {
  AuthProvider,
  Prisma,
  Role,
  UserStatus,
  type Gender,
} from '@prisma/client';
import prisma from '../../config/prisma.js';
import { getKstDateKey } from '../../utils/date.js';
import { randomReferralCode } from '../../utils/referral.js';

const authUserInclude = {
  socialAccounts: true,
  profileImageAsset: true,
  _count: {
    select: {
      novelLikes: true,
      chapterLikes: true,
    },
  },
} satisfies Prisma.UserInclude;

export type AuthUser = Prisma.UserGetPayload<{
  include: typeof authUserInclude;
}>;

const sessionUserSelect = {
  id: true,
  email: true,
  role: true,
  status: true,
  isEmailVerified: true,
  sessionVersion: true,
} satisfies Prisma.UserSelect;

export type SessionUser = Prisma.UserGetPayload<{
  select: typeof sessionUserSelect;
}>;

export interface CreateLocalUserInput {
  email: string;
  passwordHash: string;
  name: string;
  birthDate: Date;
  gender: Gender;
  marketingConsent: boolean;
  privacyConsent: boolean;
  referralCode?: string;
}

export interface CreateSocialUserInput {
  provider: AuthProvider;
  providerUserId: string;
  email: string;
  name: string;
  birthDate: Date;
  gender: Gender;
  marketingConsent: boolean;
  privacyConsent: boolean;
}

const createUniqueReferralCode = async () => {
  for (let index = 0; index < 10; index += 1) {
    const code = randomReferralCode();
    const exists = await prisma.user.findUnique({
      where: { referralCode: code },
      select: { id: true },
    });
    if (!exists) return code;
  }

  throw new Error('추천코드를 생성하지 못했습니다.');
};

const createUniqueNickName = async () => {
  for (let index = 0; index < 20; index += 1) {
    const nickName = `독자${Math.floor(100000 + Math.random() * 900000)}`;
    const exists = await prisma.user.findUnique({
      where: { nickName },
      select: { id: true },
    });
    if (!exists) return nickName;
  }

  throw new Error('기본 닉네임을 생성하지 못했습니다.');
};

export const authRepository = {
  findUserById(userId: number) {
    return prisma.user.findUnique({
      where: { id: userId },
      include: authUserInclude,
    });
  },

  findSessionUserById(userId: number) {
    return prisma.user.findUnique({
      where: { id: userId },
      select: sessionUserSelect,
    });
  },

  async ensureReferralCodeFormat(userId: number) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: authUserInclude,
    });

    if (!user) return null;
    if (user.referralCode.length === 5) return user;

    const referralCode = await createUniqueReferralCode();
    return prisma.user.update({
      where: { id: userId },
      data: { referralCode },
      include: authUserInclude,
    });
  },

  findUserByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: authUserInclude,
    });
  },

  findUserByReferralCode(referralCode: string) {
    return prisma.user.findUnique({
      where: { referralCode },
      include: authUserInclude,
    });
  },

  findSocialAccount(provider: AuthProvider, providerUserId: string) {
    return prisma.userSocialAccount.findUnique({
      where: { provider_providerUserId: { provider, providerUserId } },
      include: { user: { include: authUserInclude } },
    });
  },

  async createLocalUser(input: CreateLocalUserInput) {
    const referredBy = input.referralCode
      ? await prisma.user.findUnique({
          where: { referralCode: input.referralCode },
          select: { id: true },
        })
      : null;

    const referralCode = await createUniqueReferralCode();
    const nickName = await createUniqueNickName();
    const data: Prisma.UserCreateInput = {
      email: input.email.toLowerCase(),
      passwordHash: input.passwordHash,
      name: input.name,
      nickName,
      birthDate: input.birthDate,
      gender: input.gender,
      marketingConsent: input.marketingConsent,
      privacyConsent: input.privacyConsent,
      referralCode,
      referralBenefitGranted: false,
      role: Role.USER,
      status: UserStatus.PENDING_VERIFICATION,
      isEmailVerified: false,
      emailVerifiedAt: null,
      ...(referredBy?.id
        ? { referredBy: { connect: { id: referredBy.id } } }
        : {}),
    };

    return prisma.user.create({ data, include: authUserInclude });
  },

  async upsertSocialUser(input: CreateSocialUserInput) {
    const existingAccount = await authRepository.findSocialAccount(
      input.provider,
      input.providerUserId
    );
    if (existingAccount?.user) {
      return existingAccount.user;
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
      include: authUserInclude,
    });

    if (existingUser) {
      const nextNickName =
        existingUser.nickName ?? (await createUniqueNickName());

      await prisma.userSocialAccount.create({
        data: {
          userId: existingUser.id,
          provider: input.provider,
          providerUserId: input.providerUserId,
          email: input.email.toLowerCase(),
        },
      });

      return prisma.user.update({
        where: { id: existingUser.id },
        data: {
          isEmailVerified: true,
          emailVerifiedAt: existingUser.emailVerifiedAt ?? new Date(),
          status:
            existingUser.status === UserStatus.PENDING_VERIFICATION
              ? UserStatus.ACTIVE
              : existingUser.status,
          nickName: nextNickName,
          marketingConsent: input.marketingConsent,
          privacyConsent: input.privacyConsent,
          lastLoginAt: new Date(),
        },
        include: authUserInclude,
      });
    }

    const referralCode = await createUniqueReferralCode();
    const nickName = await createUniqueNickName();
    const data: Prisma.UserCreateInput = {
      email: input.email.toLowerCase(),
      passwordHash: null,
      name: input.name,
      nickName,
      birthDate: input.birthDate,
      gender: input.gender,
      marketingConsent: input.marketingConsent,
      privacyConsent: input.privacyConsent,
      referralCode,
      role: Role.USER,
      status: UserStatus.ACTIVE,
      isEmailVerified: true,
      emailVerifiedAt: new Date(),
      lastLoginAt: new Date(),
      socialAccounts: {
        create: {
          provider: input.provider,
          providerUserId: input.providerUserId,
          email: input.email.toLowerCase(),
        },
      },
    };

    return prisma.user.create({ data, include: authUserInclude });
  },

  createEmailVerificationToken(
    userId: number,
    tokenHash: string,
    expiresAt: Date
  ) {
    return prisma.$transaction(async (tx) => {
      await tx.emailVerificationToken.deleteMany({
        where: { userId, consumedAt: null },
      });

      return tx.emailVerificationToken.create({
        data: { userId, tokenHash, expiresAt },
      });
    });
  },

  async useEmailVerificationToken(tokenHash: string) {
    const token = await prisma.emailVerificationToken.findFirst({
      where: { tokenHash, consumedAt: null, expiresAt: { gt: new Date() } },
      include: { user: { include: authUserInclude } },
    });

    if (!token) return null;

    await prisma.emailVerificationToken.update({
      where: { id: token.id },
      data: { consumedAt: new Date() },
    });

    return token;
  },

  markUserEmailVerified(userId: number) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        isEmailVerified: true,
        emailVerifiedAt: new Date(),
      },
      include: authUserInclude,
    });
  },

  activateVerifiedUser(userId: number) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        isEmailVerified: true,
        emailVerifiedAt: new Date(),
        status: UserStatus.ACTIVE,
      },
      include: authUserInclude,
    });
  },

  createRefreshToken(
    userId: number,
    tokenHash: string,
    expiresAt: Date,
    meta: { autoLogin: boolean; userAgent?: string; ipAddress?: string }
  ) {
    return prisma.userRefreshToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt,
        autoLogin: meta.autoLogin,
        userAgent: meta.userAgent ?? null,
        ipAddress: meta.ipAddress ?? null,
      },
    });
  },

  findRefreshToken(tokenHash: string) {
    return prisma.userRefreshToken.findFirst({
      where: { tokenHash, revokedAt: null, expiresAt: { gt: new Date() } },
      include: { user: { include: authUserInclude } },
    });
  },

  revokeRefreshToken(tokenHash: string) {
    return prisma.userRefreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },

  revokeAllRefreshTokensForUser(userId: number) {
    return prisma.userRefreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },

  createPasswordResetToken(userId: number, codeHash: string, expiresAt: Date) {
    return prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.deleteMany({
        where: { userId, consumedAt: null },
      });
      return tx.passwordResetToken.create({
        data: { userId, codeHash, expiresAt },
      });
    });
  },

  async usePasswordResetToken(userId: number, codeHash: string) {
    const token = await prisma.passwordResetToken.findFirst({
      where: {
        userId,
        codeHash,
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    if (!token) return null;

    await prisma.passwordResetToken.update({
      where: { id: token.id },
      data: { consumedAt: new Date() },
    });

    return token;
  },

  updatePassword(userId: number, passwordHash: string) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash,
        sessionVersion: {
          increment: 1,
        },
      },
      include: authUserInclude,
    });
  },

  updateLastLogin(userId: number) {
    return prisma.$transaction(async (tx) => {
      const current = await tx.user.findUnique({
        where: { id: userId },
        select: { lastLoginAt: true },
      });

      const now = new Date();
      const todayKey = getKstDateKey(now);
      const lastLoginKey = current?.lastLoginAt
        ? getKstDateKey(current.lastLoginAt)
        : null;
      const shouldIncrementVisitCount =
        !lastLoginKey || lastLoginKey !== todayKey;

      return tx.user.update({
        where: { id: userId },
        data: {
          lastLoginAt: now,
          ...(shouldIncrementVisitCount
            ? { visitCount: { increment: 1 } }
            : {}),
        },
        include: authUserInclude,
      });
    });
  },

  updateProfile(
    userId: number,
    patch: {
      nickName?: string;
      bio?: string;
      favoriteGenres?: string[];
      marketingConsent?: boolean;
    }
  ) {
    const data: Prisma.UserUpdateInput = {};
    if (patch.nickName !== undefined) data.nickName = patch.nickName;
    if (patch.bio !== undefined) data.bio = patch.bio;
    if (patch.favoriteGenres !== undefined)
      data.favoriteGenres = patch.favoriteGenres;
    if (patch.marketingConsent !== undefined)
      data.marketingConsent = patch.marketingConsent;

    return prisma.user.update({
      where: { id: userId },
      data,
      include: authUserInclude,
    });
  },

  async saveProfileImage(userId: number, file: Express.Multer.File) {
    return prisma.$transaction(async (tx) => {
      const asset = await tx.uploadAsset.create({
        data: {
          uploadedById: userId,
          kind: 'PROFILE',
          storageProvider: 'LOCAL',
          originalName: file.originalname,
          mimeType: file.mimetype,
          extension: file.mimetype.split('/')[1] || null,
          fileSize: file.size,
          diskPath: file.path,
          url: `/uploads/${file.filename}`,
        },
      });

      return tx.user.update({
        where: { id: userId },
        data: {
          profileImageAssetId: asset.id,
          profileImageUrl: asset.url,
        },
        include: authUserInclude,
      });
    });
  },
};
