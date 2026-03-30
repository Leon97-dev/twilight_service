import type { Request, Response } from 'express';
import { notificationService } from './notification.service.js';

export const notificationController = {
  listNotifications: async (req: Request, res: Response) => {
    const result = await notificationService.listNotifications(req.user!);
    res.json(result);
  },

  markAsRead: async (req: Request, res: Response) => {
    const result = await notificationService.markAsRead(
      req.user!,
      Number(req.params.notificationId)
    );
    res.json(result);
  },

  markAllAsRead: async (req: Request, res: Response) => {
    const result = await notificationService.markAllAsRead(req.user!);
    res.json(result);
  },
};
