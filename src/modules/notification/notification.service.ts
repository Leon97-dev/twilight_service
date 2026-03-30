import { NotFoundError } from '../../middleware/error-handler.js';
import { notificationRepository } from './notification.repository.js';

type RequestUser = {
  id: number;
};

const mapNotification = (
  notification: Awaited<
    ReturnType<typeof notificationRepository.listByUser>
  >[number]
) => ({
  id: notification.id,
  type: notification.type,
  title: notification.title,
  message: notification.message,
  link: notification.link,
  isRead: notification.isRead,
  createdAt: notification.createdAt,
  readAt: notification.readAt,
});

export const notificationService = {
  async listNotifications(user: RequestUser) {
    const notifications = await notificationRepository.listByUser(user.id);

    return {
      message: '알림 조회에 성공했습니다.',
      notifications: notifications.map((notification) => mapNotification(notification)),
    };
  },

  async markAsRead(user: RequestUser, notificationId: number) {
    const result = await notificationRepository.markAsRead(user.id, notificationId);
    if (result.count === 0) {
      throw new NotFoundError('알림을 찾을 수 없습니다.');
    }

    return {
      message: '알림을 읽음 처리했습니다.',
    };
  },

  async markAllAsRead(user: RequestUser) {
    await notificationRepository.markAllAsRead(user.id);

    return {
      message: '모든 알림을 읽음 처리했습니다.',
    };
  },

  async createNovelNewChapterNotifications(input: {
    novelId: number;
    authorId: number;
    novelTitle: string;
    chapterNumber: number;
  }) {
    const userIds = await notificationRepository.listInterestedUserIds(
      input.novelId,
      input.authorId
    );

    await notificationRepository.createNovelNewChapterNotifications({
      userIds,
      novelTitle: input.novelTitle,
      novelId: input.novelId,
      chapterNumber: input.chapterNumber,
    });
  },
};
