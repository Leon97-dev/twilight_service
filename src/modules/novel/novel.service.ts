import { Role } from '@prisma/client';
import {
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../../middleware/error-handler.js';
import { userRepository } from '../user/user.repository.js';
import {
  novelRepository,
  type FavoriteNovelBookmarkEntity,
  type FavoriteNovelLikeEntity,
  type ManageNovelEntity,
  type PublicNovelEntity,
} from './novel.repository.js';
import type {
  CreateNovelInput,
  PublicNovelListQuery,
  UpdateNovelInput,
} from './novel.validator.js';

type RequestUser = {
  id: number;
  role: Role;
};

const canManageNovel = (user: RequestUser, authorId: number) => {
  if (user.role === Role.ADMIN || user.role === Role.SUPER_ADMIN) {
    return true;
  }

  return user.id === authorId;
};

const mapNovel = (novel: ManageNovelEntity) => {
  const primaryGenre = novel.genres[0]?.genre.name ?? '기타';

  return {
    id: novel.id,
    title: novel.title,
    slug: novel.slug,
    genre: primaryGenre,
    genres: novel.genres.map((item) => item.genre.name),
    tags: novel.tags.map((tag) => tag.name),
    description: novel.description,
    summary: novel.summary,
    coverImageUrl: novel.coverImageUrl,
    status: novel.status,
    visibility: novel.visibility,
    serialSchedule: {
      type: novel.serialScheduleType.toLowerCase(),
      days: novel.serialScheduleDays,
    },
    monetizationType: 'FREE',
    ageRating: novel.ageRating,
    chapterCount: novel.chapterCount,
    publishedChapterCount: novel.publishedChapterCount,
    views: novel.viewCount,
    likes: novel.likeCount,
    bookmarks: novel.bookmarkCount,
    comments: novel.commentCount,
    author: {
      id: novel.author.id,
      name: novel.author.nickName ?? novel.author.name,
    },
    createdAt: novel.createdAt,
    updatedAt: novel.updatedAt,
    publishedAt: novel.publishedAt,
    completedAt: novel.completedAt,
  };
};

const mapPublicNovel = (novel: PublicNovelEntity) => {
  const primaryGenre = novel.genres[0]?.genre.name ?? '기타';

  return {
    id: novel.id,
    title: novel.title,
    author: novel.author.nickName ?? novel.author.name,
    genre: primaryGenre,
    cover: novel.coverImageUrl,
    description: novel.description ?? novel.summary,
    views: novel.viewCount,
    likes: novel.likeCount,
    episodes: novel.publishedChapterCount,
    status: novel.status === 'COMPLETED' ? 'completed' : 'ongoing',
    tags: [],
    serialSchedule: {
      type: novel.serialScheduleType.toLowerCase(),
      days: novel.serialScheduleDays,
    },
  };
};

const mapFavoriteNovel = (
  favorite: FavoriteNovelLikeEntity | FavoriteNovelBookmarkEntity,
  source: 'LIKE' | 'BOOKMARK'
) => ({
  ...mapPublicNovel(favorite.novel),
  addedAt: favorite.createdAt,
  source,
});

export const novelService = {
  async listPublic(query: PublicNovelListQuery) {
    const novels = await novelRepository.listPublic(query);

    return {
      message: '공개 작품 목록 조회에 성공했습니다.',
      novels: novels.map((novel) => mapPublicNovel(novel)),
    };
  },

  async getHomeSections() {
    const [popular, recent, ranking, genres] = await novelRepository.listHomeSections();

    return {
      message: '홈 작품 목록 조회에 성공했습니다.',
      genres: genres.map((genre) => genre.name),
      sections: {
        popular: popular.map((novel) => mapPublicNovel(novel)),
        recent: recent.map((novel) => mapPublicNovel(novel)),
        ranking: ranking.map((novel) => mapPublicNovel(novel)),
      },
    };
  },

  async getPublicNovel(novelId: number) {
    const novel = await novelRepository.findPublicById(novelId);
    if (!novel) {
      throw new NotFoundError('작품을 찾을 수 없습니다.');
    }

    return {
      message: '공개 작품 조회에 성공했습니다.',
      novel: mapPublicNovel(novel),
    };
  },

  async listFavorites(user: RequestUser) {
    const [likedNovels, bookmarkedNovels] = await Promise.all([
      novelRepository.listLikedByUser(user.id),
      novelRepository.listBookmarkedByUser(user.id),
    ]);

    return {
      message: '선호작 목록 조회에 성공했습니다.',
      likedNovels: likedNovels.map((novel) => mapFavoriteNovel(novel, 'LIKE')),
      bookmarkedNovels: bookmarkedNovels.map((novel) =>
        mapFavoriteNovel(novel, 'BOOKMARK')
      ),
    };
  },

  async listMine(user: RequestUser) {
    const novels = await novelRepository.listMine(user.id, user.role);

    return {
      message: '내 작품 목록 조회에 성공했습니다.',
      novels: novels.map((novel) => mapNovel(novel)),
    };
  },

  async getMine(user: RequestUser, novelId: number) {
    const novel = await novelRepository.findManageById(novelId);
    if (!novel) {
      throw new NotFoundError('작품을 찾을 수 없습니다.');
    }

    if (!canManageNovel(user, novel.authorId)) {
      throw new ForbiddenError('작품을 조회할 권한이 없습니다.');
    }

    return {
      message: '작품 조회에 성공했습니다.',
      novel: mapNovel(novel),
    };
  },

  async createNovel(user: RequestUser, input: CreateNovelInput) {
    const existingUser = await userRepository.findById(user.id);
    if (!existingUser) {
      throw new UnauthorizedError(
        '로그인 정보가 유효하지 않습니다. 다시 로그인해 주세요.'
      );
    }

    const novel = await novelRepository.createNovel(user.id, input);

    return {
      message: '작품이 등록되었습니다.',
      novel: mapNovel(novel),
    };
  },

  async updateNovel(user: RequestUser, novelId: number, input: UpdateNovelInput) {
    const current = await novelRepository.findManageById(novelId);
    if (!current) {
      throw new NotFoundError('작품을 찾을 수 없습니다.');
    }

    if (!canManageNovel(user, current.authorId)) {
      throw new ForbiddenError('작품을 수정할 권한이 없습니다.');
    }

    const novel = await novelRepository.updateNovel(novelId, input);

    return {
      message: '작품이 수정되었습니다.',
      novel: mapNovel(novel),
    };
  },

  async deleteNovel(user: RequestUser, novelId: number) {
    const current = await novelRepository.findManageById(novelId);
    if (!current) {
      throw new NotFoundError('작품을 찾을 수 없습니다.');
    }

    if (!canManageNovel(user, current.authorId)) {
      throw new ForbiddenError('작품을 삭제할 권한이 없습니다.');
    }

    await novelRepository.deleteNovel(novelId);

    return {
      message: '작품이 삭제되었습니다.',
    };
  },
};
