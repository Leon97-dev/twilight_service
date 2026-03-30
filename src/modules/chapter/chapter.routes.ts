import { Router } from 'express';
import { optionalAuth, requireAuth } from '../../middleware/auth.js';
import asyncHandler from '../../middleware/async-handler.js';
import {
  validate,
  validateParams,
  validateQuery,
} from '../../middleware/validate.js';
import { chapterController } from './chapter.controller.js';
import {
  chapterIdParamsSchema,
  chapterListQuerySchema,
  chapterNovelParamsSchema,
  chapterNumberParamsSchema,
  createChapterSchema,
  updateChapterSchema,
} from './chapter.validator.js';

export const chapterRouter = Router();

chapterRouter.get(
  '/novels/:novelId/chapters',
  validateParams(chapterNovelParamsSchema),
  validateQuery(chapterListQuerySchema),
  asyncHandler(chapterController.listPublicChapters)
);

chapterRouter.get(
  '/novels/:novelId/chapters/:chapterNumber',
  optionalAuth,
  validateParams(chapterNumberParamsSchema),
  asyncHandler(chapterController.getPublicChapter)
);

chapterRouter.post(
  '/chapters/:chapterId/purchase',
  requireAuth,
  validateParams(chapterIdParamsSchema),
  asyncHandler(chapterController.purchaseChapter)
);

chapterRouter.get(
  '/me/novels/:novelId/chapters',
  requireAuth,
  validateParams(chapterNovelParamsSchema),
  asyncHandler(chapterController.listManageChapters)
);

chapterRouter.get(
  '/me/chapters/:chapterId',
  requireAuth,
  validateParams(chapterIdParamsSchema),
  asyncHandler(chapterController.getManageChapter)
);

chapterRouter.post(
  '/me/novels/:novelId/chapters',
  requireAuth,
  validateParams(chapterNovelParamsSchema),
  validate(createChapterSchema),
  asyncHandler(chapterController.createChapter)
);

chapterRouter.patch(
  '/me/chapters/:chapterId',
  requireAuth,
  validateParams(chapterIdParamsSchema),
  validate(updateChapterSchema),
  asyncHandler(chapterController.updateChapter)
);

chapterRouter.delete(
  '/me/chapters/:chapterId',
  requireAuth,
  validateParams(chapterIdParamsSchema),
  asyncHandler(chapterController.deleteChapter)
);
