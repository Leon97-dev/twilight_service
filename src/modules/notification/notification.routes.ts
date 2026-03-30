import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import asyncHandler from '../../middleware/async-handler.js';
import { validateParams } from '../../middleware/validate.js';
import { notificationController } from './notification.controller.js';
import { notificationIdParamSchema } from './notification.validator.js';

export const notificationRouter = Router();

notificationRouter.get(
  '/users/me/notifications',
  requireAuth,
  asyncHandler(notificationController.listNotifications)
);

notificationRouter.post(
  '/users/me/notifications/read-all',
  requireAuth,
  asyncHandler(notificationController.markAllAsRead)
);

notificationRouter.post(
  '/users/me/notifications/:notificationId/read',
  requireAuth,
  validateParams(notificationIdParamSchema),
  asyncHandler(notificationController.markAsRead)
);
