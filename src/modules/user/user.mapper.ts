const REFERRAL_REWARD_LIMIT = 10;

export const getUserRank = (readCount = 0, visitCount = 0) => {
  if (readCount >= 200 && visitCount >= 100) {
    return { level: 6, title: 'VIP 독자', icon: '💎', color: '#34F6F2' };
  }
  if (readCount >= 100 && visitCount >= 50) {
    return { level: 5, title: '전설 독자', icon: '⭐', color: '#fbbf24' };
  }
  if (readCount >= 50 && visitCount >= 30) {
    return { level: 4, title: '마스터 독자', icon: '👑', color: '#a855f7' };
  }
  if (readCount >= 30 && visitCount >= 10) {
    return { level: 3, title: '열정 독자', icon: '🔥', color: '#f59e0b' };
  }
  if (readCount >= 10 && visitCount >= 5) {
    return { level: 2, title: '일반 독자', icon: '📖', color: '#3b82f6' };
  }

  return { level: 1, title: '새싹 독자', icon: '🌱', color: '#22c55e' };
};

type PublicUserLike = {
  id: number;
  email: string;
  name: string;
  nickName: string | null;
  createdAt: Date;
  birthDate: Date;
  gender: unknown;
  role: unknown;
  status: unknown;
  bio: string | null;
  profileImageUrl: string | null;
  identityVerifiedAt: Date | null;
  adultVerifiedAt: Date | null;
  marketingConsent: boolean;
  privacyConsent: boolean;
  isEmailVerified: boolean;
  emailVerifiedAt: Date | null;
  referralCode: string;
  referredById: number | null;
  referralBenefitGranted: boolean;
  lastLoginAt: Date | null;
  favoriteGenres: string[];
  readCount: number;
  visitCount: number;
  updatedAt: Date;
  socialAccounts: Array<{
    provider: unknown;
    providerUserId: string;
    email: string | null;
  }>;
  _count: {
    novelLikes: number;
    chapterLikes: number;
  };
  chargedMoney?: number;
  freeMoney?: number;
  novelUpdateNotificationEnabled?: boolean;
};

export const toPublicUser = (
  user: PublicUserLike,
  referralRewardCount = 0
) => ({
  rank: getUserRank(user.readCount, user.visitCount),
  stats: {
    readCount: user.readCount,
    visitCount: user.visitCount,
    likedNovelCount: user._count.novelLikes,
    likedChapterCount: user._count.chapterLikes,
  },
  ...(typeof user.chargedMoney === 'number' &&
  typeof user.freeMoney === 'number'
    ? {
        money: {
          total: user.chargedMoney + user.freeMoney,
          charged: user.chargedMoney,
          free: user.freeMoney,
        },
      }
    : {}),
  id: user.id,
  email: user.email,
  name: user.name,
  nickName: user.nickName,
  joinedAt: user.createdAt,
  birthDate: user.birthDate,
  gender: user.gender,
  role: user.role,
  status: user.status,
  bio: user.bio,
  profileImageUrl: user.profileImageUrl,
  identityVerifiedAt: user.identityVerifiedAt,
  adultVerifiedAt: user.adultVerifiedAt,
  isIdentityVerified: Boolean(user.identityVerifiedAt),
  isAdultVerified: Boolean(user.adultVerifiedAt),
  marketingConsent: user.marketingConsent,
  privacyConsent: user.privacyConsent,
  isEmailVerified: user.isEmailVerified,
  emailVerifiedAt: user.emailVerifiedAt,
  referralCode: user.referralCode,
  referredById: user.referredById,
  referralBenefitGranted: user.referralBenefitGranted,
  referralStats: {
    rewardCount: referralRewardCount,
    rewardLimit: REFERRAL_REWARD_LIMIT,
    remainingSlots: Math.max(REFERRAL_REWARD_LIMIT - referralRewardCount, 0),
  },
  lastLoginAt: user.lastLoginAt,
  favoriteGenres: user.favoriteGenres,
  novelUpdateNotificationEnabled: Boolean(user.novelUpdateNotificationEnabled),
  readCount: user.readCount,
  visitCount: user.visitCount,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
  socialAccounts: user.socialAccounts.map((account) => ({
    provider: account.provider,
    providerUserId: account.providerUserId,
    email: account.email,
  })),
});
