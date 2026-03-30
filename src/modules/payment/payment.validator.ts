import { z } from 'zod';

export const prepareMoneyChargeSchema = z.object({
  amount: z.coerce
    .number()
    .int()
    .min(1000, '충전 금액은 1,000원 이상이어야 합니다.')
    .max(500000, '충전 금액은 500,000원 이하여야 합니다.'),
  payMethod: z.enum(['CARD', 'MOBILE']).default('CARD'),
});

export const adminCreditMoneySchema = z.object({
  amount: z.coerce
    .number()
    .int()
    .min(1000, '테스트 충전 금액은 1,000원 이상이어야 합니다.')
    .max(500000, '테스트 충전 금액은 500,000원 이하여야 합니다.'),
});

export const completeMoneyChargeSchema = z.object({
  paymentId: z.string().trim().min(1, 'paymentId가 필요합니다.'),
});

export const cancelMoneyChargeSchema = z.object({
  paymentId: z.string().trim().min(1, 'paymentId가 필요합니다.'),
  reason: z
    .string()
    .trim()
    .min(1, '취소 사유를 입력해 주세요.')
    .max(200, '취소 사유는 200자 이하여야 합니다.')
    .default('고객 요청'),
});

export type PrepareMoneyChargeInput = z.infer<typeof prepareMoneyChargeSchema>;
export type CompleteMoneyChargeInput = z.infer<typeof completeMoneyChargeSchema>;
export type CancelMoneyChargeInput = z.infer<typeof cancelMoneyChargeSchema>;
export type AdminCreditMoneyInput = z.infer<typeof adminCreditMoneySchema>;
