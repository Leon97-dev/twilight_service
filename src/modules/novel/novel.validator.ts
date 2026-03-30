import {
  NovelStatus,
  NovelVisibility,
  SerialScheduleType,
} from '@prisma/client';
import { z } from 'zod';

export const novelIdParamsSchema = z.object({
  novelId: z.coerce.number().int().positive('올바른 작품 ID가 아닙니다.'),
});

export const publicNovelListQuerySchema = z.object({
  genre: z.string().trim().optional(),
  sort: z.enum(['popular', 'likes', 'recent']).optional().default('popular'),
});

const novelWriteFields = {
  title: z.string().trim().min(1, '작품 제목을 입력해 주세요.').max(120),
  genre: z.string().trim().min(1, '대표 장르를 입력해 주세요.').max(30),
  description: z.string().trim().min(1, '작품 소개를 입력해 주세요.').max(5000),
  coverImageUrl: z.string().trim().max(500).optional(),
  tags: z.array(z.string().trim().min(1).max(20)).max(5).optional().default([]),
  serialScheduleType: z
    .nativeEnum(SerialScheduleType)
    .optional()
    .default(SerialScheduleType.FREE),
  serialScheduleDays: z.array(z.string().trim().min(1).max(5)).max(7).optional().default([]),
  status: z.nativeEnum(NovelStatus).optional().default(NovelStatus.DRAFT),
  visibility: z
    .nativeEnum(NovelVisibility)
    .optional()
    .default(NovelVisibility.PUBLIC),
  ageRating: z.coerce.number().int().min(0).max(19).optional().default(0),
} satisfies Record<string, z.ZodTypeAny>;

export const createNovelSchema = z
  .object(novelWriteFields)
  .superRefine((value, ctx) => {
    if (
      value.serialScheduleType === SerialScheduleType.WEEKLY &&
      value.serialScheduleDays.length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['serialScheduleDays'],
        message: '요일별 연재는 최소 1개 이상의 요일이 필요합니다.',
      });
    }
  });

export const updateNovelSchema = z
  .object({
    title: novelWriteFields.title.optional(),
    genre: novelWriteFields.genre.optional(),
    description: novelWriteFields.description.optional(),
    coverImageUrl: novelWriteFields.coverImageUrl,
    tags: novelWriteFields.tags,
    serialScheduleType: z.nativeEnum(SerialScheduleType).optional(),
    serialScheduleDays: novelWriteFields.serialScheduleDays,
    status: z.nativeEnum(NovelStatus).optional(),
    visibility: z.nativeEnum(NovelVisibility).optional(),
    ageRating: z.coerce.number().int().min(0).max(19).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: '수정할 항목이 없습니다.',
  })
  .superRefine((value, ctx) => {
    if (
      value.serialScheduleType === SerialScheduleType.WEEKLY &&
      value.serialScheduleDays !== undefined &&
      value.serialScheduleDays.length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['serialScheduleDays'],
        message: '요일별 연재는 최소 1개 이상의 요일이 필요합니다.',
      });
    }
  });

export type NovelIdParams = z.infer<typeof novelIdParamsSchema>;
export type PublicNovelListQuery = z.infer<typeof publicNovelListQuerySchema>;
export type CreateNovelInput = z.infer<typeof createNovelSchema>;
export type UpdateNovelInput = z.infer<typeof updateNovelSchema>;
