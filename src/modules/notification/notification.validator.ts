import { z } from 'zod';

export const notificationIdParamSchema = z.object({
  notificationId: z.coerce.number().int().positive('유효한 알림 ID가 필요합니다.'),
});

export type NotificationIdParamInput = z.infer<typeof notificationIdParamSchema>;
