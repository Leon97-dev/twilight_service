import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma.js';
import type {
  CommentReportListQuery,
  CreateCommentInput,
  ReportCommentInput,
  ResolveCommentReportInput,
  UpdateCommentInput,
} from './comment.validator.js';

const buildCommentInclude = (viewerId?: number) =>
  ({
    user: {
      select: {
        id: true,
        name: true,
        nickName: true,
        profileImageUrl: true,
        readCount: true,
        visitCount: true,
      },
    },
    chapter: {
      select: {
        id: true,
        novelId: true,
        number: true,
      },
    },
    likes: viewerId
      ? {
          where: { userId: viewerId },
          select: { userId: true },
        }
      : false,
  }) satisfies Prisma.CommentInclude;

export type CommentEntity = Prisma.CommentGetPayload<{
  include: ReturnType<typeof buildCommentInclude>;
}>;

const buildCommentReportInclude = () =>
  ({
    reporter: {
      select: {
        id: true,
        email: true,
        nickName: true,
        name: true,
      },
    },
    comment: {
      include: {
        user: {
          select: {
            id: true,
            email: true,
            nickName: true,
            name: true,
          },
        },
        chapter: {
          select: {
            id: true,
            number: true,
            title: true,
            novelId: true,
          },
        },
      },
    },
  }) satisfies Prisma.CommentReportInclude;

export type CommentReportEntity = Prisma.CommentReportGetPayload<{
  include: ReturnType<typeof buildCommentReportInclude>;
}>;

export const commentRepository = {
  listByChapter(chapterId: number, viewerId?: number) {
    return prisma.comment.findMany({
      where: {
        chapterId,
        parentId: null,
        isDeleted: false,
        ...(viewerId
          ? {
              blocks: {
                none: { userId: viewerId },
              },
            }
          : {}),
      },
      include: buildCommentInclude(viewerId),
      orderBy: { createdAt: 'asc' },
    });
  },

  findById(commentId: number, viewerId?: number) {
    return prisma.comment.findUnique({
      where: { id: commentId },
      include: buildCommentInclude(viewerId),
    });
  },

  async createComment(userId: number, chapterId: number, input: CreateCommentInput) {
    return prisma.$transaction(async (tx) => {
      const chapter = await tx.chapter.findUniqueOrThrow({
        where: { id: chapterId },
        select: {
          id: true,
          novelId: true,
        },
      });

      const comment = await tx.comment.create({
        data: {
          userId,
          chapterId,
          novelId: chapter.novelId,
          content: input.content,
        },
        include: buildCommentInclude(userId),
      });

      await tx.chapter.update({
        where: { id: chapterId },
        data: { commentCount: { increment: 1 } },
      });

      await tx.novel.update({
        where: { id: chapter.novelId },
        data: { commentCount: { increment: 1 } },
      });

      return comment;
    });
  },

  updateComment(commentId: number, input: UpdateCommentInput, viewerId?: number) {
    return prisma.comment.update({
      where: { id: commentId },
      data: {
        content: input.content,
      },
      include: buildCommentInclude(viewerId),
    });
  },

  async deleteComment(commentId: number, viewerId?: number) {
    return prisma.$transaction(async (tx) => {
      const current = await tx.comment.findUniqueOrThrow({
        where: { id: commentId },
        select: {
          id: true,
          novelId: true,
          chapterId: true,
          isDeleted: true,
        },
      });

      if (!current.isDeleted) {
        await tx.comment.update({
          where: { id: commentId },
          data: {
            isDeleted: true,
            deletedAt: new Date(),
            content: '삭제된 댓글입니다.',
          },
        });

        if (current.chapterId) {
          await tx.chapter.update({
            where: { id: current.chapterId },
            data: { commentCount: { decrement: 1 } },
          });
        }

        if (current.novelId) {
          await tx.novel.update({
            where: { id: current.novelId },
            data: { commentCount: { decrement: 1 } },
          });
        }
      }

      return tx.comment.findUniqueOrThrow({
        where: { id: commentId },
        include: buildCommentInclude(viewerId),
      });
    });
  },

  reportComment(userId: number, commentId: number, input: ReportCommentInput) {
    return prisma.commentReport.upsert({
      where: {
        commentId_reporterId: {
          commentId,
          reporterId: userId,
        },
      },
      update: {
        reason: input.reason,
        status: 'PENDING',
        resolvedAt: null,
      },
      create: {
        reporterId: userId,
        commentId,
        reason: input.reason,
      },
    });
  },

  blockComment(userId: number, commentId: number) {
    return prisma.commentBlock.upsert({
      where: {
        userId_commentId: {
          userId,
          commentId,
        },
      },
      update: {},
      create: {
        userId,
        commentId,
      },
    });
  },

  unblockComment(userId: number, commentId: number) {
    return prisma.commentBlock.deleteMany({
      where: {
        userId,
        commentId,
      },
    });
  },

  listReports(query: CommentReportListQuery) {
    return prisma.commentReport.findMany({
      where: {
        ...(query.status ? { status: query.status } : {}),
      },
      include: buildCommentReportInclude(),
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    });
  },

  resolveReport(reportId: number, input: ResolveCommentReportInput) {
    return prisma.commentReport.update({
      where: { id: reportId },
      data: {
        status: input.status,
        resolvedAt: new Date(),
      },
      include: buildCommentReportInclude(),
    });
  },
};
