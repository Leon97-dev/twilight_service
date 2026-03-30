import { z } from 'zod';

export const novelIdParamsSchema = z.object({
  novelId: z.coerce.number().int().positive('올바른 작품 ID가 아닙니다.'),
});

export const chapterIdParamsSchema = z.object({
  chapterId: z.coerce.number().int().positive('올바른 회차 ID가 아닙니다.'),
});

export const commentIdParamsSchema = z.object({
  commentId: z.coerce.number().int().positive('올바른 댓글 ID가 아닙니다.'),
});
