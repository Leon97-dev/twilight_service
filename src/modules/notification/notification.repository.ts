import { NotificationType, Prisma } from '@prisma/client';
import prisma from '../../config/prisma.js';

const notificationSelect = {
  id: true,
  type: true,
  title: true,
  message: true,
  link: true,
  isRead: true,
  createdAt: true,
  readAt: true,
} satisfies Prisma.NotificationSelect;

export type NotificationEntity = Prisma.NotificationGetPayload<{
  select: typeof notificationSelect;
}>;

export const notificationRepository = {
  listByUser(userId: number) {
    return prisma.notification.findMany({
      where: { userId },
      select: notificationSelect,
      orderBy: [{ isRead: 'asc' }, { createdAt: 'desc' }],
      take: 50,
    });
  },

  markAsRead(userId: number, notificationId: number) {
    return prisma.notification.updateMany({
      where: {
        id: notificationId,
        userId,
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
  },

  markAllAsRead(userId: number) {
    return prisma.notification.updateMany({
      where: {
        userId,
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
  },

  async listInterestedUserIds(novelId: number, authorId: number) {
    const [likes, bookmarks] = await Promise.all([
      prisma.novelLike.findMany({
        where: {
          novelId,
          userId: { not: authorId },
          user: {
            status: 'ACTIVE',
            novelUpdateNotificationEnabled: true,
          },
        },
        select: { userId: true },
      }),
      prisma.novelBookmark.findMany({
        where: {
          novelId,
          userId: { not: authorId },
          user: {
            status: 'ACTIVE',
            novelUpdateNotificationEnabled: true,
          },
        },
        select: { userId: true },
      }),
    ]);

    return [...new Set([...likes, ...bookmarks].map((item) => item.userId))];
  },

  createNovelNewChapterNotifications(input: {
    userIds: number[];
    novelTitle: string;
    novelId: number;
    chapterNumber: number;
  }) {
    if (input.userIds.length === 0) {
      return Promise.resolve({ count: 0 });
    }

    return prisma.notification.createMany({
      data: input.userIds.map((userId) => ({
        userId,
        type: NotificationType.NOVEL_NEW_CHAPTER,
        title: '새 화 업데이트',
        message: `${input.novelTitle} ${input.chapterNumber}화가 공개되었습니다.`,
        link: `/episode/${input.novelId}/${input.chapterNumber}`,
      })),
    });
  },
};
