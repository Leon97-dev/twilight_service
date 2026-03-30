import { ChapterStatus } from '@prisma/client';
import { z } from 'zod';

export const chapterNovelParamsSchema = z.object({
  novelId: z.coerce.number().int().positive('올바른 작품 ID가 아닙니다.'),
});

export const chapterNumberParamsSchema = z.object({
  novelId: z.coerce.number().int().positive('올바른 작품 ID가 아닙니다.'),
  chapterNumber: z.coerce
    .number()
    .int()
    .positive('올바른 회차 번호가 아닙니다.'),
});

export const chapterIdParamsSchema = z.object({
  chapterId: z.coerce.number().int().positive('올바른 회차 ID가 아닙니다.'),
});

export const chapterListQuerySchema = z.object({
  sort: z.enum(['latest', 'oldest']).optional().default('latest'),
});

const chapterWriteFields = {
  title: z.string().trim().min(1, '회차 제목을 입력해 주세요.').max(120),
  content: z.string().trim().min(1, '회차 내용을 입력해 주세요.'),
  summary: z.string().trim().max(500).optional(),
  thumbnailImageUrl: z.string().trim().max(500).optional(),
  isFree: z.boolean().optional().default(true),
  price: z.coerce.number().int().min(0, '회차 가격은 0 이상이어야 합니다.').optional(),
  status: z.nativeEnum(ChapterStatus).optional().default(ChapterStatus.DRAFT),
  scheduledAt: z
    .string()
    .datetime('예약 발행 일시 형식이 올바르지 않습니다.')
    .optional(),
  number: z.coerce.number().int().positive().optional(),
} satisfies Record<string, z.ZodTypeAny>;

export const createChapterSchema = z
  .object(chapterWriteFields)
  .superRefine((value, ctx) => {
    if (value.status === ChapterStatus.SCHEDULED && !value.scheduledAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scheduledAt'],
        message: '예약 발행에는 scheduledAt이 필요합니다.',
      });
    }

    if (value.isFree === false && (value.price ?? 0) <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['price'],
        message: '유료 회차는 가격이 필요합니다.',
      });
    }
  });

export const updateChapterSchema = z
  .object({
    title: chapterWriteFields.title.optional(),
    content: chapterWriteFields.content.optional(),
    summary: chapterWriteFields.summary,
    thumbnailImageUrl: chapterWriteFields.thumbnailImageUrl,
    isFree: z.boolean().optional(),
    price: chapterWriteFields.price,
    status: z.nativeEnum(ChapterStatus).optional(),
    scheduledAt: z
      .union([
        z.string().datetime('예약 발행 일시 형식이 올바르지 않습니다.'),
        z.null(),
      ])
      .optional(),
    number: z.coerce.number().int().positive().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: '수정할 항목이 없습니다.',
  })
  .superRefine((value, ctx) => {
    if (value.status === ChapterStatus.SCHEDULED && !value.scheduledAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scheduledAt'],
        message: '예약 발행에는 scheduledAt이 필요합니다.',
      });
    }

    if (value.isFree === false && value.price !== undefined && value.price <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['price'],
        message: '유료 회차는 가격이 필요합니다.',
      });
    }
  });

export type ChapterNovelParams = z.infer<typeof chapterNovelParamsSchema>;
export type ChapterNumberParams = z.infer<typeof chapterNumberParamsSchema>;
export type ChapterIdParams = z.infer<typeof chapterIdParamsSchema>;
export type ChapterListQuery = z.infer<typeof chapterListQuerySchema>;
export type CreateChapterInput = z.infer<typeof createChapterSchema>;
export type UpdateChapterInput = z.infer<typeof updateChapterSchema>;
