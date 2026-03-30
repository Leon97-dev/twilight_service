import { z } from 'zod';

export const chapterIdParamsSchema = z.object({
  chapterId: z.coerce.number().int().positive('올바른 회차 ID가 아닙니다.'),
});

export const commentIdParamsSchema = z.object({
  commentId: z.coerce.number().int().positive('올바른 댓글 ID가 아닙니다.'),
});

export const reportIdParamsSchema = z.object({
  reportId: z.coerce.number().int().positive('올바른 신고 ID가 아닙니다.'),
});

export const createCommentSchema = z.object({
  content: z.string().trim().min(1, '댓글 내용을 입력해 주세요.').max(1000),
});

export const updateCommentSchema = z.object({
  content: z.string().trim().min(1, '댓글 내용을 입력해 주세요.').max(1000),
});

export const reportCommentSchema = z.object({
  reason: z.string().trim().min(1, '신고 사유를 입력해 주세요.').max(300),
});

export const commentReportListQuerySchema = z.object({
  status: z.enum(['PENDING', 'RESOLVED', 'REJECTED']).optional(),
});

export const resolveCommentReportSchema = z.object({
  status: z.enum(['RESOLVED', 'REJECTED']),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type UpdateCommentInput = z.infer<typeof updateCommentSchema>;
export type ReportCommentInput = z.infer<typeof reportCommentSchema>;
export type CommentReportListQuery = z.infer<typeof commentReportListQuerySchema>;
export type ResolveCommentReportInput = z.infer<typeof resolveCommentReportSchema>;
