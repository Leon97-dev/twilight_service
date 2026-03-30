import { Router } from 'express';
import { imageUpload } from '../../config/multer.js';
import { requireAuth } from '../../middleware/auth.js';
import asyncHandler from '../../middleware/async-handler.js';
import { validate } from '../../middleware/validate.js';
import { userController } from './user.controller.js';
import {
  deleteAccountSchema,
  registerReferralCodeSchema,
  updateProfileSchema,
} from './user.validator.js';

export const userRouter = Router();
userRouter.get('/me', requireAuth, asyncHandler(userController.getMe));
userRouter.patch(
  '/me',
  requireAuth,
  validate(updateProfileSchema),
  asyncHandler(userController.updateMe)
);
userRouter.delete(
  '/me',
  requireAuth,
  validate(deleteAccountSchema),
  asyncHandler(userController.deleteMe)
);
userRouter.post(
  '/me/avatar',
  requireAuth,
  imageUpload.single('avatar'),
  asyncHandler(userController.uploadAvatar)
);
userRouter.post(
  '/me/identity-verification',
  requireAuth,
  asyncHandler(userController.verifyIdentity)
);
userRouter.post(
  '/me/adult-verification',
  requireAuth,
  asyncHandler(userController.verifyAdult)
);
userRouter.post(
  '/me/referral-code',
  requireAuth,
  validate(registerReferralCodeSchema),
  asyncHandler(userController.registerReferralCode)
);
userRouter.post(
  '/me/social-accounts/:provider',
  requireAuth,
  asyncHandler(userController.linkSocialAccount)
);
userRouter.delete(
  '/me/social-accounts/:provider',
  requireAuth,
  asyncHandler(userController.unlinkSocialAccount)
);
