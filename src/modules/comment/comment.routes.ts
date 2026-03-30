import { Router } from 'express';
import { Role } from '@prisma/client';
import { optionalAuth, requireAuth, requireRoles } from '../../middleware/auth.js';
import asyncHandler from '../../middleware/async-handler.js';
import { validate, validateParams, validateQuery } from '../../middleware/validate.js';
import { commentController } from './comment.controller.js';
import {
  commentReportListQuerySchema,
  chapterIdParamsSchema,
  commentIdParamsSchema,
  createCommentSchema,
  reportIdParamsSchema,
  reportCommentSchema,
  resolveCommentReportSchema,
  updateCommentSchema,
} from './comment.validator.js';

export const commentRouter = Router();

commentRouter.get(
  '/chapters/:chapterId/comments',
  optionalAuth,
  validateParams(chapterIdParamsSchema),
  asyncHandler(commentController.listByChapter)
);

commentRouter.post(
  '/chapters/:chapterId/comments',
  requireAuth,
  validateParams(chapterIdParamsSchema),
  validate(createCommentSchema),
  asyncHandler(commentController.createComment)
);

commentRouter.patch(
  '/comments/:commentId',
  requireAuth,
  validateParams(commentIdParamsSchema),
  validate(updateCommentSchema),
  asyncHandler(commentController.updateComment)
);

commentRouter.delete(
  '/comments/:commentId',
  requireAuth,
  validateParams(commentIdParamsSchema),
  asyncHandler(commentController.deleteComment)
);

commentRouter.post(
  '/comments/:commentId/report',
  requireAuth,
  validateParams(commentIdParamsSchema),
  validate(reportCommentSchema),
  asyncHandler(commentController.reportComment)
);

commentRouter.post(
  '/comments/:commentId/block',
  requireAuth,
  validateParams(commentIdParamsSchema),
  asyncHandler(commentController.blockComment)
);

commentRouter.delete(
  '/comments/:commentId/block',
  requireAuth,
  validateParams(commentIdParamsSchema),
  asyncHandler(commentController.unblockComment)
);

commentRouter.get(
  '/admin/comment-reports',
  requireAuth,
  requireRoles(Role.ADMIN, Role.SUPER_ADMIN),
  validateQuery(commentReportListQuerySchema),
  asyncHandler(commentController.listReports)
);

commentRouter.patch(
  '/admin/comment-reports/:reportId',
  requireAuth,
  requireRoles(Role.ADMIN, Role.SUPER_ADMIN),
  validateParams(reportIdParamsSchema),
  validate(resolveCommentReportSchema),
  asyncHandler(commentController.resolveReport)
);

commentRouter.delete(
  '/admin/comments/:commentId',
  requireAuth,
  requireRoles(Role.ADMIN, Role.SUPER_ADMIN),
  validateParams(commentIdParamsSchema),
  asyncHandler(commentController.adminDeleteComment)
);
