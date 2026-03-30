import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import asyncHandler from '../../middleware/async-handler.js';
import { validate, validateParams, validateQuery } from '../../middleware/validate.js';
import { novelController } from './novel.controller.js';
import {
  createNovelSchema,
  novelIdParamsSchema,
  publicNovelListQuerySchema,
  updateNovelSchema,
} from './novel.validator.js';

export const novelRouter = Router();

novelRouter.get('/novels/home', asyncHandler(novelController.getHomeSections));

novelRouter.get(
  '/novels',
  validateQuery(publicNovelListQuerySchema),
  asyncHandler(novelController.listPublic)
);

novelRouter.get(
  '/novels/:novelId',
  validateParams(novelIdParamsSchema),
  asyncHandler(novelController.getPublicNovel)
);

novelRouter.get(
  '/me/favorites',
  requireAuth,
  asyncHandler(novelController.listFavorites)
);

novelRouter.get('/me/novels', requireAuth, asyncHandler(novelController.listMine));

novelRouter.get(
  '/me/novels/:novelId',
  requireAuth,
  validateParams(novelIdParamsSchema),
  asyncHandler(novelController.getMine)
);

novelRouter.post(
  '/me/novels',
  requireAuth,
  validate(createNovelSchema),
  asyncHandler(novelController.createNovel)
);

novelRouter.patch(
  '/me/novels/:novelId',
  requireAuth,
  validateParams(novelIdParamsSchema),
  validate(updateNovelSchema),
  asyncHandler(novelController.updateNovel)
);

novelRouter.delete(
  '/me/novels/:novelId',
  requireAuth,
  validateParams(novelIdParamsSchema),
  asyncHandler(novelController.deleteNovel)
);
