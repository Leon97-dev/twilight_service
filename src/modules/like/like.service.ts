import { likeRepository } from './like.repository.js';

type RequestUser = {
  id: number;
};

export const likeService = {
  async toggleNovelLike(user: RequestUser, novelId: number) {
    const result = await likeRepository.toggleNovelLike(user.id, novelId);

    return {
      message:
        result.liked ? '작품 좋아요가 등록되었습니다.' : '작품 좋아요가 취소되었습니다.',
      ...result,
    };
  },

  async toggleChapterLike(user: RequestUser, chapterId: number) {
    const result = await likeRepository.toggleChapterLike(user.id, chapterId);

    return {
      message:
        result.liked ? '회차 좋아요가 등록되었습니다.' : '회차 좋아요가 취소되었습니다.',
      ...result,
    };
  },

  async toggleNovelBookmark(user: RequestUser, novelId: number) {
    const result = await likeRepository.toggleNovelBookmark(user.id, novelId);

    return {
      message: result.bookmarked
        ? '작품 북마크가 등록되었습니다.'
        : '작품 북마크가 취소되었습니다.',
      ...result,
    };
  },

  async toggleCommentLike(user: RequestUser, commentId: number) {
    const result = await likeRepository.toggleCommentLike(user.id, commentId);

    return {
      message:
        result.liked ? '댓글 좋아요가 등록되었습니다.' : '댓글 좋아요가 취소되었습니다.',
      ...result,
    };
  },
};
