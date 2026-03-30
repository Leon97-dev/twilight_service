import { z } from 'zod';

export const updateProfileSchema = z.object({
  nickName: z
    .string()
    .trim()
    .min(2, '닉네임은 최소 2자 이상이어야 합니다.')
    .max(30)
    .optional(),
  bio: z
    .string()
    .trim()
    .max(500, '자기소개는 500자 이하여야 합니다.')
    .optional(),
  favoriteGenres: z
    .array(z.string().trim().min(1).max(20))
    .max(10, '선호 장르는 최대 10개까지 선택할 수 있습니다.')
    .optional(),
  marketingConsent: z.boolean().optional(),
  novelUpdateNotificationEnabled: z.boolean().optional(),
});

export const registerReferralCodeSchema = z.object({
  referralCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{5}$/, '추천인 코드는 5자리 대문자 영문과 숫자만 사용할 수 있습니다.'),
});

export const deleteAccountSchema = z.object({
  confirmationText: z.literal('탈퇴', {
    message: '계정 삭제를 진행하려면 확인 문구로 "탈퇴"를 입력해 주세요.',
  }),
});

export const socialProviderSchema = z.object({
  provider: z.enum(['GOOGLE', 'NAVER', 'KAKAO']),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type SocialProviderInput = z.infer<typeof socialProviderSchema>;
export type RegisterReferralCodeInput = z.infer<typeof registerReferralCodeSchema>;
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;
