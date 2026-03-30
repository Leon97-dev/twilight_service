import { Router } from 'express';
import { requireAuth, requireRoles } from '../../middleware/auth.js';
import asyncHandler from '../../middleware/async-handler.js';
import { validate } from '../../middleware/validate.js';
import { paymentController } from './payment.controller.js';
import {
  adminCreditMoneySchema,
  cancelMoneyChargeSchema,
  completeMoneyChargeSchema,
  prepareMoneyChargeSchema,
} from './payment.validator.js';
import { Role } from '@prisma/client';

export const paymentRouter = Router();

paymentRouter.post(
  '/payments/money/prepare',
  requireAuth,
  validate(prepareMoneyChargeSchema),
  asyncHandler(paymentController.prepareMoneyCharge)
);

paymentRouter.post(
  '/payments/money/complete',
  requireAuth,
  validate(completeMoneyChargeSchema),
  asyncHandler(paymentController.completeMoneyCharge)
);

paymentRouter.get(
  '/payments/money/charges',
  requireAuth,
  asyncHandler(paymentController.listMoneyCharges)
);

paymentRouter.post(
  '/payments/money/admin-credit',
  requireAuth,
  requireRoles(Role.ADMIN, Role.SUPER_ADMIN),
  validate(adminCreditMoneySchema),
  asyncHandler(paymentController.adminCreditMoney)
);

paymentRouter.post(
  '/payments/money/cancel',
  requireAuth,
  validate(cancelMoneyChargeSchema),
  asyncHandler(paymentController.cancelMoneyCharge)
);
