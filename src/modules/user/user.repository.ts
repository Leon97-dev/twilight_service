import type { Express } from 'express';
import { AuthProvider, FreeMoneySource, Prisma, UserStatus } from '@prisma/client';
import prisma from '../../config/prisma.js';

const REFERRAL_REWARD_LIMIT = 10;

const userProfileInclude = {
  socialAccounts: true,
  profileImageAsset: true,
  _count: {
    select: {
      novelLikes: true,
      chapterLikes: true,
    },
  },
} satisfies Prisma.UserInclude;

export type UserProfileEntity = Prisma.UserGetPayload<{
  include: typeof userProfileInclude;
}>;

const buildProfilePatch = (patch: {
  nickName?: string;
  bio?: string;
  favoriteGenres?: string[];
  marketingConsent?: boolean;
  novelUpdateNotificationEnabled?: boolean;
}) => {
  const data: Prisma.UserUpdateInput = {};
  if (patch.nickName !== undefined) data.nickName = patch.nickName;
  if (patch.bio !== undefined) data.bio = patch.bio;
  if (patch.favoriteGenres !== undefined) data.favoriteGenres = patch.favoriteGenres;
  if (patch.marketingConsent !== undefined) data.marketingConsent = patch.marketingConsent;
  if (patch.novelUpdateNotificationEnabled !== undefined) {
    data.novelUpdateNotificationEnabled = patch.novelUpdateNotificationEnabled;
  }
  return data;
};

const zeroExpiredFreeMoneyTx = async (
  tx: Prisma.TransactionClient,
  userId: number
) => {
  const now = new Date();
  await tx.freeMoneyGrant.updateMany({
    where: {
      userId,
      remainingAmount: { gt: 0 },
      expiresAt: { lte: now },
    },
    data: {
      remainingAmount: 0,
    },
  });
};

const getActiveFreeMoneyTotalTx = async (
  tx: Prisma.TransactionClient,
  userId: number
) => {
  const now = new Date();
  const aggregate = await tx.freeMoneyGrant.aggregate({
    where: {
      userId,
      remainingAmount: { gt: 0 },
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    _sum: {
      remainingAmount: true,
    },
  });

  return aggregate._sum.remainingAmount ?? 0;
};

const syncFreeMoneyBalanceTx = async (
  tx: Prisma.TransactionClient,
  userId: number
) => {
  await zeroExpiredFreeMoneyTx(tx, userId);
  const freeMoney = await getActiveFreeMoneyTotalTx(tx, userId);

  await tx.user.update({
    where: { id: userId },
    data: { freeMoney },
  });

  return freeMoney;
};

export const userRepository = {
  findById(userId: number) {
    return prisma.user.findUnique({
      where: { id: userId },
      include: userProfileInclude,
    });
  },

  async syncFreeMoneyBalance(userId: number) {
    return prisma.$transaction(async (tx) => {
      await syncFreeMoneyBalanceTx(tx, userId);

      return tx.user.findUniqueOrThrow({
        where: { id: userId },
        include: userProfileInclude,
      });
    });
  },

  countGrantedReferralRewards(userId: number) {
    return prisma.freeMoneyGrant.count({
      where: {
        userId,
        sourceType: FreeMoneySource.REFERRAL_REWARD,
      },
    });
  },

  listExpiringFreeMoneyGrants(userId: number) {
    return prisma.freeMoneyGrant.findMany({
      where: {
        userId,
        remainingAmount: { gt: 0 },
        expiresAt: { gt: new Date() },
      },
      select: {
        id: true,
        sourceType: true,
        amount: true,
        remainingAmount: true,
        expiresAt: true,
        description: true,
        createdAt: true,
      },
      orderBy: [{ expiresAt: 'asc' }, { createdAt: 'asc' }],
    });
  },

  updateProfile(
    userId: number,
    patch: {
      nickName?: string;
      bio?: string;
      favoriteGenres?: string[];
      marketingConsent?: boolean;
      novelUpdateNotificationEnabled?: boolean;
    }
  ) {
    return prisma.user.update({
      where: { id: userId },
      data: buildProfilePatch(patch),
      include: userProfileInclude,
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
        include: userProfileInclude,
      });
    });
  },

  verifyIdentity(userId: number) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        identityVerifiedAt: new Date(),
      },
      include: userProfileInclude,
    });
  },

  verifyAdult(userId: number) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        adultVerifiedAt: new Date(),
      },
      include: userProfileInclude,
    });
  },

  async registerReferralCode(userId: number, referredById: number) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        referredById,
      },
      include: userProfileInclude,
    });
  },

  async tryGrantReferralReward(
    referredUserId: number,
    amount: number,
    expiresAt: Date,
    description: string
  ) {
    return prisma.$transaction(async (tx) => {
      const referredUser = await tx.user.findUniqueOrThrow({
        where: { id: referredUserId },
        select: {
          id: true,
          referredById: true,
          referralBenefitGranted: true,
        },
      });

      if (!referredUser.referredById || referredUser.referralBenefitGranted) {
        return false;
      }

      const existingReward = await tx.freeMoneyGrant.findFirst({
        where: {
          userId: referredUser.referredById,
          sourceType: FreeMoneySource.REFERRAL_REWARD,
          sourceUserId: referredUserId,
        },
        select: { id: true },
      });

      if (existingReward) {
        await tx.user.update({
          where: { id: referredUserId },
          data: {
            referralBenefitGranted: true,
          },
        });

        return false;
      }

      const rewardCount = await tx.freeMoneyGrant.count({
        where: {
          userId: referredUser.referredById,
          sourceType: FreeMoneySource.REFERRAL_REWARD,
        },
      });

      if (rewardCount >= REFERRAL_REWARD_LIMIT) {
        return false;
      }

      await syncFreeMoneyBalanceTx(tx, referredUser.referredById);

      await tx.freeMoneyGrant.create({
        data: {
          userId: referredUser.referredById,
          sourceType: FreeMoneySource.REFERRAL_REWARD,
          amount,
          remainingAmount: amount,
          expiresAt,
          description,
          sourceUserId: referredUserId,
        },
      });

      await tx.user.update({
        where: { id: referredUser.referredById },
        data: {
          freeMoney: { increment: amount },
        },
      });

      await tx.user.update({
        where: { id: referredUserId },
        data: {
          referralBenefitGranted: true,
        },
      });

      return true;
    });
  },

  async linkSocialAccount(userId: number, provider: AuthProvider) {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { email: true },
    });

    await prisma.userSocialAccount.upsert({
      where: {
        provider_providerUserId: {
          provider,
          providerUserId: `${provider.toLowerCase()}-${userId}`,
        },
      },
      update: {
        email: user.email,
      },
      create: {
        userId,
        provider,
        providerUserId: `${provider.toLowerCase()}-${userId}`,
        email: user.email,
      },
    });

    return prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: userProfileInclude,
    });
  },

  async unlinkSocialAccount(userId: number, provider: AuthProvider) {
    await prisma.userSocialAccount.deleteMany({
      where: { userId, provider },
    });

    return prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: userProfileInclude,
    });
  },

  async withdrawAccount(userId: number) {
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.findUniqueOrThrow({
        where: { id: userId },
        select: {
          id: true,
          role: true,
          status: true,
        },
      });

      const now = new Date();
      const withdrawnEmail = `withdrawn+${user.id}-${now.getTime()}@twilight.local`;
      const withdrawnReferralCode = `WD${user.id}${now.getTime().toString(36).slice(-8)}`.slice(
        0,
        20
      );
      const withdrawnNickname = `탈퇴한회원${user.id}`;

      await tx.userRefreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      });

      await tx.userSocialAccount.deleteMany({
        where: { userId },
      });

      await tx.emailVerificationToken.deleteMany({
        where: { userId },
      });

      await tx.passwordResetToken.deleteMany({
        where: { userId },
      });

      return tx.user.update({
        where: { id: userId },
        data: {
          email: withdrawnEmail,
          passwordHash: null,
          name: '탈퇴한 회원',
          nickName: withdrawnNickname,
          birthDate: new Date('1970-01-01'),
          gender: 'NONE',
          status: UserStatus.WITHDRAWN,
          bio: null,
          profileImageUrl: null,
          profileImageAssetId: null,
          identityVerifiedAt: null,
          adultVerifiedAt: null,
          marketingConsent: false,
          privacyConsent: false,
          isEmailVerified: false,
          emailVerifiedAt: null,
          referralCode: withdrawnReferralCode,
          chargedMoney: 0,
          freeMoney: 0,
          lastLoginAt: null,
          favoriteGenres: [],
          deletedAt: now,
          anonymizedAt: now,
        },
        include: userProfileInclude,
      });
    });
  },

  async linkSocialAccountWithProfile(
    userId: number,
    provider: AuthProvider,
    providerUserId: string,
    email?: string | null
  ) {
    await prisma.userSocialAccount.upsert({
      where: {
        provider_providerUserId: {
          provider,
          providerUserId,
        },
      },
      update: {
        userId,
        ...(email !== undefined ? { email } : {}),
      },
      create: {
        userId,
        provider,
        providerUserId,
        ...(email ? { email } : {}),
      },
    });

    return prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: userProfileInclude,
    });
  },
};
