import { Role } from '@prisma/client';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../middleware/error-handler.js';
import {
  commentRepository,
  type CommentEntity,
  type CommentReportEntity,
} from './comment.repository.js';
import { getUserRank } from '../user/user.mapper.js';
import type {
  CommentReportListQuery,
  CreateCommentInput,
  ReportCommentInput,
  ResolveCommentReportInput,
  UpdateCommentInput,
} from './comment.validator.js';

type RequestUser = {
  id: number;
  role?: Role;
};

const canManageComment = (user: RequestUser, comment: CommentEntity) => {
  if (user.role === Role.ADMIN || user.role === Role.SUPER_ADMIN) {
    return true;
  }

  return user.id === comment.userId;
};

const mapComment = (comment: CommentEntity, user?: RequestUser) => ({
  id: comment.id,
  episodeId: comment.chapterId,
  novelId: comment.chapter?.novelId ?? comment.novelId,
  episodeNumber: comment.chapter?.number ?? 0,
  userId: comment.userId,
  userName: comment.user.nickName ?? comment.user.name,
  userAvatar: comment.user.profileImageUrl,
  userRank: getUserRank(comment.user.readCount, comment.user.visitCount),
  content: comment.content,
  createdAt: comment.createdAt,
  updatedAt: comment.updatedAt,
  likes: comment.likeCount,
  isDeleted: comment.isDeleted,
  isLiked: comment.likes.length > 0,
  canEdit: !!user && canManageComment(user, comment) && !comment.isDeleted,
  canDelete: !!user && canManageComment(user, comment),
});

const mapReport = (report: CommentReportEntity) => ({
  id: report.id,
  status: report.status,
  reason: report.reason,
  createdAt: report.createdAt,
  resolvedAt: report.resolvedAt,
  reporter: {
    id: report.reporter.id,
    name: report.reporter.nickName ?? report.reporter.name,
    email: report.reporter.email,
  },
  comment: {
    id: report.comment.id,
    content: report.comment.content,
    isDeleted: report.comment.isDeleted,
    createdAt: report.comment.createdAt,
    author: {
      id: report.comment.user.id,
      name: report.comment.user.nickName ?? report.comment.user.name,
      email: report.comment.user.email,
    },
    chapter: report.comment.chapter
      ? {
          id: report.comment.chapter.id,
          number: report.comment.chapter.number,
          title: report.comment.chapter.title,
          novelId: report.comment.chapter.novelId,
        }
      : null,
  },
});

export const commentService = {
  async listByChapter(chapterId: number, user?: RequestUser) {
    const comments = await commentRepository.listByChapter(chapterId, user?.id);

    return {
      message: '댓글 목록 조회에 성공했습니다.',
      comments: comments.map((comment) => mapComment(comment, user)),
    };
  },

  async createComment(user: RequestUser, chapterId: number, input: CreateCommentInput) {
    const comment = await commentRepository.createComment(user.id, chapterId, input);

    return {
      message: '댓글이 등록되었습니다.',
      comment: mapComment(comment, user),
    };
  },

  async updateComment(user: RequestUser, commentId: number, input: UpdateCommentInput) {
    const current = await commentRepository.findById(commentId, user.id);
    if (!current) {
      throw new NotFoundError('댓글을 찾을 수 없습니다.');
    }

    if (!canManageComment(user, current)) {
      throw new ForbiddenError('댓글을 수정할 권한이 없습니다.');
    }

    if (current.isDeleted) {
      throw new ValidationError('삭제된 댓글은 수정할 수 없습니다.');
    }

    const comment = await commentRepository.updateComment(commentId, input, user.id);

    return {
      message: '댓글이 수정되었습니다.',
      comment: mapComment(comment, user),
    };
  },

  async deleteComment(user: RequestUser, commentId: number) {
    const current = await commentRepository.findById(commentId, user.id);
    if (!current) {
      throw new NotFoundError('댓글을 찾을 수 없습니다.');
    }

    if (!canManageComment(user, current)) {
      throw new ForbiddenError('댓글을 삭제할 권한이 없습니다.');
    }

    const comment = await commentRepository.deleteComment(commentId, user.id);

    return {
      message: '댓글이 삭제되었습니다.',
      comment: mapComment(comment, user),
    };
  },

  async reportComment(user: RequestUser, commentId: number, input: ReportCommentInput) {
    const current = await commentRepository.findById(commentId, user.id);
    if (!current || current.isDeleted) {
      throw new NotFoundError('댓글을 찾을 수 없습니다.');
    }

    if (current.userId === user.id) {
      throw new ValidationError('본인 댓글은 신고할 수 없습니다.');
    }

    await commentRepository.reportComment(user.id, commentId, input);

    return {
      message: '댓글이 신고되었습니다.',
    };
  },

  async blockComment(user: RequestUser, commentId: number) {
    const current = await commentRepository.findById(commentId, user.id);
    if (!current || current.isDeleted) {
      throw new NotFoundError('댓글을 찾을 수 없습니다.');
    }

    await commentRepository.blockComment(user.id, commentId);

    return {
      message: '댓글이 차단되었습니다.',
    };
  },

  async unblockComment(user: RequestUser, commentId: number) {
    await commentRepository.unblockComment(user.id, commentId);

    return {
      message: '댓글 차단이 해제되었습니다.',
    };
  },

  async listReports(_user: RequestUser, query: CommentReportListQuery) {
    const reports = await commentRepository.listReports(query);

    return {
      message: '댓글 신고 목록 조회에 성공했습니다.',
      reports: reports.map((report) => mapReport(report)),
    };
  },

  async resolveReport(
    _user: RequestUser,
    reportId: number,
    input: ResolveCommentReportInput
  ) {
    const report = await commentRepository.resolveReport(reportId, input);

    return {
      message:
        input.status === 'RESOLVED'
          ? '댓글 신고를 처리 완료로 변경했습니다.'
          : '댓글 신고를 반려했습니다.',
      report: mapReport(report),
    };
  },

  async adminDeleteComment(user: RequestUser, commentId: number) {
    if (user.role !== Role.ADMIN && user.role !== Role.SUPER_ADMIN) {
      throw new ForbiddenError('관리자 권한이 필요합니다.');
    }

    return this.deleteComment(user, commentId);
  },
};
