import type { Express } from 'express';
import { AuthProvider, Role, UserStatus } from '@prisma/client';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../middleware/error-handler.js';
import { getKstDateKey } from '../../utils/date.js';
import { authRepository } from '../auth/auth.repository.js';
import { toPublicUser } from './user.mapper.js';
import type {
  DeleteAccountInput,
  RegisterReferralCodeInput,
  UpdateProfileInput,
} from './user.validator.js';
import { type UserProfileEntity, userRepository } from './user.repository.js';

const REFERRAL_REWARD_AMOUNT = 3000;
const REFERRAL_REWARD_EXPIRES_IN_DAYS = 30;
const REFERRAL_REWARD_LIMIT = 10;

const isSameKstDay = (left: Date, right: Date) =>
  getKstDateKey(left) === getKstDateKey(right);

const addDays = (date: Date, days: number) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

const getMeOrThrow = async (userId: number) => {
  await userRepository.syncFreeMoneyBalance(userId);
  const user = await authRepository.ensureReferralCodeFormat(userId);
  if (!user) {
    throw new NotFoundError('사용자를 찾을 수 없습니다.');
  }
  if (user.status === UserStatus.SUSPENDED) {
    throw new ForbiddenError('정지된 계정입니다.');
  }
  if (user.status === UserStatus.WITHDRAWN) {
    throw new ForbiddenError('탈퇴한 계정입니다.');
  }
  return user;
};

const maybeGrantReferralReward = async (user: Pick<
  UserProfileEntity,
  'id' | 'referredById' | 'referralBenefitGranted' | 'identityVerifiedAt' | 'createdAt'
>) => {
  if (!user.referredById || user.referralBenefitGranted || !user.identityVerifiedAt) {
    return false;
  }

  const now = new Date();
  if (!isSameKstDay(user.createdAt, now)) {
    return false;
  }

  return userRepository.tryGrantReferralReward(
    user.id,
    REFERRAL_REWARD_AMOUNT,
    addDays(now, REFERRAL_REWARD_EXPIRES_IN_DAYS),
    '추천 보상'
  );
};

export const userService = {
  async getMe(userId: number) {
    const user = await getMeOrThrow(userId);
    const referralRewardCount =
      await userRepository.countGrantedReferralRewards(userId);

    return {
      message: '프로필 조회에 성공했습니다.',
      user: toPublicUser(user, referralRewardCount),
    };
  },

  async updateMe(userId: number, patch: UpdateProfileInput) {
    await getMeOrThrow(userId);

    const cleanPatch = {
      ...(patch.nickName !== undefined ? { nickName: patch.nickName } : {}),
      ...(patch.bio !== undefined ? { bio: patch.bio } : {}),
      ...(patch.favoriteGenres !== undefined
        ? { favoriteGenres: patch.favoriteGenres }
        : {}),
      ...(patch.marketingConsent !== undefined
        ? { marketingConsent: patch.marketingConsent }
        : {}),
      ...(patch.novelUpdateNotificationEnabled !== undefined
        ? {
            novelUpdateNotificationEnabled: patch.novelUpdateNotificationEnabled,
          }
        : {}),
    };

    const updatedUser = await userRepository.updateProfile(userId, cleanPatch);
    const referralRewardCount =
      await userRepository.countGrantedReferralRewards(userId);
    return {
      message: '프로필이 수정되었습니다.',
      user: toPublicUser(updatedUser, referralRewardCount),
    };
  },

  async uploadAvatar(userId: number, file: Express.Multer.File) {
    await getMeOrThrow(userId);
    const updatedUser = await userRepository.saveProfileImage(userId, file);
    const referralRewardCount =
      await userRepository.countGrantedReferralRewards(userId);

    return {
      message: '프로필 사진이 업로드되었습니다.',
      user: toPublicUser(updatedUser, referralRewardCount),
    };
  },

  async verifyIdentity(userId: number) {
    const currentUser = await getMeOrThrow(userId);
    const wasAlreadyVerified = Boolean(currentUser.identityVerifiedAt);
    await userRepository.verifyIdentity(userId);
    let rewardGranted = false;
    if (!wasAlreadyVerified) {
      rewardGranted = await maybeGrantReferralReward({
        ...currentUser,
        identityVerifiedAt: new Date(),
      });
    }
    const updatedUser = await getMeOrThrow(userId);
    const referralRewardCount =
      await userRepository.countGrantedReferralRewards(userId);

    return {
      message: rewardGranted
        ? '본인 인증이 완료되었습니다. 추천 보상 3,000 무료 머니가 지급되었습니다.'
        : '본인 인증이 완료되었습니다.',
      user: toPublicUser(updatedUser, referralRewardCount),
    };
  },

  async verifyAdult(userId: number) {
    await getMeOrThrow(userId);
    const updatedUser = await userRepository.verifyAdult(userId);
    const referralRewardCount =
      await userRepository.countGrantedReferralRewards(userId);

    return {
      message: '성인 인증이 완료되었습니다.',
      user: toPublicUser(updatedUser, referralRewardCount),
    };
  },

  async linkSocialAccount(userId: number, provider: AuthProvider) {
    await getMeOrThrow(userId);
    const updatedUser = await userRepository.linkSocialAccount(userId, provider);
    const referralRewardCount =
      await userRepository.countGrantedReferralRewards(userId);

    return {
      message: `${provider} 연동이 완료되었습니다.`,
      user: toPublicUser(updatedUser, referralRewardCount),
    };
  },

  async unlinkSocialAccount(userId: number, provider: AuthProvider) {
    await getMeOrThrow(userId);
    const updatedUser = await userRepository.unlinkSocialAccount(userId, provider);
    const referralRewardCount =
      await userRepository.countGrantedReferralRewards(userId);

    return {
      message: `${provider} 연동이 해제되었습니다.`,
      user: toPublicUser(updatedUser, referralRewardCount),
    };
  },

  async registerReferralCode(userId: number, input: RegisterReferralCodeInput) {
    const user = await getMeOrThrow(userId);

    if (user.referredById) {
      throw new ConflictError('추천인 코드는 계정당 한 번만 등록할 수 있습니다.');
    }

    if (user.referralCode === input.referralCode) {
      throw new ValidationError('본인 추천코드는 등록할 수 없습니다.');
    }

    const referrer = await authRepository.findUserByReferralCode(input.referralCode);
    if (!referrer) {
      throw new ValidationError('유효하지 않은 추천코드입니다.');
    }

    await userRepository.registerReferralCode(userId, referrer.id);
    const rewardCandidate = await getMeOrThrow(userId);
    const rewardGranted = await maybeGrantReferralReward(rewardCandidate);
    const updatedUser = await getMeOrThrow(userId);
    const referralRewardCount =
      await userRepository.countGrantedReferralRewards(userId);

    return {
      message: rewardGranted
        ? '추천인 코드가 등록되었습니다. 추천 보상 3,000 무료 머니가 지급되었습니다.'
        : '추천인 코드가 등록되었습니다.',
      user: toPublicUser(updatedUser, referralRewardCount),
    };
  },

  async deleteMe(userId: number, input: DeleteAccountInput) {
    const user = await getMeOrThrow(userId);

    if (user.role !== Role.USER) {
      throw new ForbiddenError('관리자 계정은 이 경로에서 삭제할 수 없습니다.');
    }

    if (input.confirmationText !== '탈퇴') {
      throw new ValidationError(
        '계정 삭제를 진행하려면 확인 문구로 "탈퇴"를 입력해 주세요.'
      );
    }

    await userRepository.withdrawAccount(userId);

    return {
      message:
        '계정이 삭제되었습니다. 개인정보는 비식별화 처리되었고, 현재 세션은 종료됩니다.',
      redirectTo: '/login',
    };
  },
};
