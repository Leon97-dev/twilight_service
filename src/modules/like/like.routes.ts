import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import asyncHandler from '../../middleware/async-handler.js';
import { validateParams } from '../../middleware/validate.js';
import { likeController } from './like.controller.js';
import {
  chapterIdParamsSchema,
  commentIdParamsSchema,
  novelIdParamsSchema,
} from './like.validator.js';

export const likeRouter = Router();

likeRouter.post(
  '/novels/:novelId/like',
  requireAuth,
  validateParams(novelIdParamsSchema),
  asyncHandler(likeController.toggleNovelLike)
);

likeRouter.post(
  '/novels/:novelId/bookmark',
  requireAuth,
  validateParams(novelIdParamsSchema),
  asyncHandler(likeController.toggleNovelBookmark)
);

likeRouter.post(
  '/chapters/:chapterId/like',
  requireAuth,
  validateParams(chapterIdParamsSchema),
  asyncHandler(likeController.toggleChapterLike)
);

likeRouter.post(
  '/comments/:commentId/like',
  requireAuth,
  validateParams(commentIdParamsSchema),
  asyncHandler(likeController.toggleCommentLike)
);
