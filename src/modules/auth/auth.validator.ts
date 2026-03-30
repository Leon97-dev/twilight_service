import { z } from 'zod';

const getNameValidationMessage = (value: string) => {
  const trimmed = value.trim();

  if (!trimmed) {
    return '이름은 필수입니다.';
  }

  if (/[ㄱ-ㅎㅏ-ㅣ]/.test(trimmed)) {
    return '이름을 정확하게 입력해 주세요.';
  }

  if (
    /\s/.test(trimmed) ||
    /[0-9]/.test(trimmed) ||
    /[^A-Za-z가-힣]/.test(trimmed)
  ) {
    return '숫자, 특수문자, 띄어쓰기 제외하고 2~20자 사이로 작성하세요.';
  }

  if (trimmed.length < 2 || trimmed.length > 20) {
    return '숫자, 특수문자, 띄어쓰기 제외하고 2~20자 사이로 작성하세요.';
  }

  return null;
};

const nameSchema = z
  .string()
  .trim()
  .superRefine((value, ctx) => {
    const message = getNameValidationMessage(value);
    if (!message) return;

    ctx.addIssue({
      code: 'custom',
      message,
    });
  });

const passwordSchema = z
  .string()
  .min(8, '비밀번호는 8자 이상이어야 합니다.')
  .max(32, '비밀번호는 32자 이하이어야 합니다.')
  .regex(/[A-Za-z]/, '비밀번호에 영문을 포함해야 합니다.')
  .regex(/[0-9]/, '비밀번호에 숫자를 포함해야 합니다.')
  .regex(/[^A-Za-z0-9]/, '비밀번호에 특수문자를 포함해야 합니다.');

const birthDateSchema = z
  .string()
  .trim()
  .regex(
    /^\d{8}$/,
    '생년월일 형식이 올바르지 않습니다. YYYYMMDD 형식으로 입력해 주세요.'
  )
  .refine((value) => {
    const year = Number(value.slice(0, 4));
    const month = Number(value.slice(4, 6));
    const day = Number(value.slice(6, 8));
    const date = new Date(Date.UTC(year, month - 1, day));

    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  }, '유효한 생년월일을 입력해 주세요.')
  .transform(
    (value) => `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`
  );

export const signupSchema = z.object({
  email: z.email('유효하지 않은 이메일 형식입니다.'),
  password: passwordSchema,
  name: nameSchema,
  birthDate: birthDateSchema,
  gender: z.enum(['NONE', 'MALE', 'FEMALE']).default('NONE'),
  referralCode: z
    .string()
    .trim()
    .length(5, '추천인 코드는 5자리여야 합니다.')
    .optional(),
  marketingConsent: z.boolean().optional().default(false),
  privacyConsent: z
    .boolean()
    .refine((value) => value, '개인정보 수집 및 이용 동의는 필수입니다.'),
});

export const verifyEmailQuerySchema = z.object({
  token: z.string().trim().min(1, '이메일 인증 토큰이 필요합니다.'),
});

export const resendVerificationEmailSchema = z.object({
  email: z.email('유효하지 않은 이메일 형식입니다.'),
});

export const loginSchema = z.object({
  email: z.email('유효하지 않은 이메일 형식입니다.'),
  password: z.string().min(1, '비밀번호를 입력해 주세요.'),
  saveId: z.boolean().optional().default(false),
  autoLogin: z.boolean().optional().default(false),
});

export const socialLoginSchema = z.object({
  provider: z.enum(['GOOGLE', 'NAVER', 'KAKAO']),
  providerUserId: z.string().trim().min(1, '소셜 계정 식별자가 필요합니다.'),
  email: z.email('유효하지 않은 이메일 형식입니다.'),
  name: nameSchema,
  birthDate: birthDateSchema.optional(),
  gender: z.enum(['NONE', 'MALE', 'FEMALE']).optional().default('NONE'),
  marketingConsent: z.boolean().optional().default(false),
  privacyConsent: z.boolean().optional().default(true),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, '리프레시 토큰이 필요합니다.').optional(),
});

export const passwordResetRequestSchema = z.object({
  email: z.email('유효하지 않은 이메일 형식입니다.'),
});

export const passwordResetConfirmSchema = z.object({
  email: z.email('유효하지 않은 이메일 형식입니다.'),
  code: z.string().trim().length(6, '인증 코드는 6자리여야 합니다.'),
  newPassword: passwordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, '현재 비밀번호를 입력해 주세요.'),
  newPassword: passwordSchema,
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type SocialLoginInput = z.infer<typeof socialLoginSchema>;
export type ResendVerificationEmailInput = z.infer<
  typeof resendVerificationEmailSchema
>;
export type PasswordResetRequestInput = z.infer<
  typeof passwordResetRequestSchema
>;
export type PasswordResetConfirmInput = z.infer<
  typeof passwordResetConfirmSchema
>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
