import prisma from '../../config/prisma.js';

export const likeRepository = {
  async toggleNovelLike(userId: number, novelId: number) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.novelLike.findUnique({
        where: {
          userId_novelId: {
            userId,
            novelId,
          },
        },
      });

      if (existing) {
        await tx.novelLike.delete({
          where: {
            userId_novelId: {
              userId,
              novelId,
            },
          },
        });

        const novel = await tx.novel.update({
          where: { id: novelId },
          data: { likeCount: { decrement: 1 } },
          select: { likeCount: true },
        });

        return { liked: false, likeCount: Math.max(novel.likeCount, 0) };
      }

      await tx.novelLike.create({
        data: {
          userId,
          novelId,
        },
      });

      const novel = await tx.novel.update({
        where: { id: novelId },
        data: { likeCount: { increment: 1 } },
        select: { likeCount: true },
      });

      return { liked: true, likeCount: novel.likeCount };
    });
  },

  async toggleChapterLike(userId: number, chapterId: number) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.chapterLike.findUnique({
        where: {
          userId_chapterId: {
            userId,
            chapterId,
          },
        },
      });

      if (existing) {
        await tx.chapterLike.delete({
          where: {
            userId_chapterId: {
              userId,
              chapterId,
            },
          },
        });

        const chapter = await tx.chapter.update({
          where: { id: chapterId },
          data: { likeCount: { decrement: 1 } },
          select: { likeCount: true },
        });

        return { liked: false, likeCount: Math.max(chapter.likeCount, 0) };
      }

      await tx.chapterLike.create({
        data: {
          userId,
          chapterId,
        },
      });

      const chapter = await tx.chapter.update({
        where: { id: chapterId },
        data: { likeCount: { increment: 1 } },
        select: { likeCount: true },
      });

      return { liked: true, likeCount: chapter.likeCount };
    });
  },

  async toggleNovelBookmark(userId: number, novelId: number) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.novelBookmark.findUnique({
        where: {
          userId_novelId: {
            userId,
            novelId,
          },
        },
      });

      if (existing) {
        await tx.novelBookmark.delete({
          where: {
            userId_novelId: {
              userId,
              novelId,
            },
          },
        });

        const novel = await tx.novel.update({
          where: { id: novelId },
          data: { bookmarkCount: { decrement: 1 } },
          select: { bookmarkCount: true },
        });

        return {
          bookmarked: false,
          bookmarkCount: Math.max(novel.bookmarkCount, 0),
        };
      }

      await tx.novelBookmark.create({
        data: {
          userId,
          novelId,
        },
      });

      const novel = await tx.novel.update({
        where: { id: novelId },
        data: { bookmarkCount: { increment: 1 } },
        select: { bookmarkCount: true },
      });

      return { bookmarked: true, bookmarkCount: novel.bookmarkCount };
    });
  },

  async toggleCommentLike(userId: number, commentId: number) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.commentLike.findUnique({
        where: {
          userId_commentId: {
            userId,
            commentId,
          },
        },
      });

      if (existing) {
        await tx.commentLike.delete({
          where: {
            userId_commentId: {
              userId,
              commentId,
            },
          },
        });

        const comment = await tx.comment.update({
          where: { id: commentId },
          data: { likeCount: { decrement: 1 } },
          select: { likeCount: true },
        });

        return { liked: false, likeCount: Math.max(comment.likeCount, 0) };
      }

      await tx.commentLike.create({
        data: {
          userId,
          commentId,
        },
      });

      const comment = await tx.comment.update({
        where: { id: commentId },
        data: { likeCount: { increment: 1 } },
        select: { likeCount: true },
      });

      return { liked: true, likeCount: comment.likeCount };
    });
  },
};
