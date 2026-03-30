import type { Request, Response } from 'express';
import { paymentService } from './payment.service.js';

export const paymentController = {
  prepareMoneyCharge: async (req: Request, res: Response) => {
    const result = await paymentService.prepareMoneyCharge(req.user!, req.body);
    res.status(201).json(result);
  },

  adminCreditMoney: async (req: Request, res: Response) => {
    const result = await paymentService.adminCreditMoney(req.user!, req.body);
    res.status(201).json(result);
  },

  completeMoneyCharge: async (req: Request, res: Response) => {
    const result = await paymentService.completeMoneyCharge(req.user!, req.body);
    res.json(result);
  },

  listMoneyCharges: async (req: Request, res: Response) => {
    const result = await paymentService.listMoneyCharges(req.user!);
    res.json(result);
  },

  cancelMoneyCharge: async (req: Request, res: Response) => {
    const result = await paymentService.cancelMoneyCharge(req.user!, req.body);
    res.json(result);
  },
};
