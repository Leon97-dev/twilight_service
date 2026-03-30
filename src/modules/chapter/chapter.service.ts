import { Role } from '@prisma/client';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../middleware/error-handler.js';
import {
  chapterRepository,
  type ChapterEntity,
  type ChapterListEntity,
  type NovelSummaryEntity,
} from './chapter.repository.js';
import type {
  CreateChapterInput,
  UpdateChapterInput,
} from './chapter.validator.js';
import { notificationService } from '../notification/notification.service.js';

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

const mapNovel = (novel: NovelSummaryEntity) => ({
  id: novel.id,
  title: novel.title,
  summary: novel.summary,
  description: novel.description,
  coverImageUrl: novel.coverImageUrl,
  status: novel.status,
  visibility: novel.visibility,
  authorId: novel.authorId,
  authorName: novel.author.nickName ?? novel.author.name,
  chapterCount: novel.chapterCount,
  publishedChapterCount: novel.publishedChapterCount,
  likeCount: novel.likeCount,
  viewCount: novel.viewCount,
  ageRating: novel.ageRating,
  serialSchedule: {
    type: novel.serialScheduleType.toLowerCase(),
    days: novel.serialScheduleDays,
  },
});

const mapChapterListItem = (chapter: ChapterListEntity) => ({
  id: chapter.id,
  novelId: chapter.novelId,
  number: chapter.number,
  title: chapter.title,
  summary: chapter.summary,
  isFree: chapter.isFree,
  price: chapter.price,
  status: chapter.status,
  publishedAt: chapter.publishedAt,
  createdAt: chapter.createdAt,
  updatedAt: chapter.updatedAt,
  views: chapter.viewCount,
  likes: chapter.likeCount,
  comments: chapter.commentCount,
});

const mapChapterDetail = (chapter: ChapterEntity) => ({
  id: chapter.id,
  novelId: chapter.novelId,
  authorId: chapter.authorId,
  number: chapter.number,
  title: chapter.title,
  content: chapter.content,
  summary: chapter.summary,
  thumbnailImageUrl: chapter.thumbnailImageUrl,
  wordCount: chapter.wordCount,
  isFree: chapter.isFree,
  price: chapter.price,
  status: chapter.status,
  publishedAt: chapter.publishedAt,
  scheduledAt: chapter.scheduledAt,
  createdAt: chapter.createdAt,
  updatedAt: chapter.updatedAt,
  views: chapter.viewCount,
  likes: chapter.likeCount,
  comments: chapter.commentCount,
  author: {
    id: chapter.author.id,
    name: chapter.author.nickName ?? chapter.author.name,
    profileImageUrl: chapter.author.profileImageUrl,
  },
});

export const chapterService = {
  async listPublicChapters(novelId: number, sort: 'latest' | 'oldest') {
    const novel = await chapterRepository.findNovelById(novelId);
    if (!novel) {
      throw new NotFoundError('작품을 찾을 수 없습니다.');
    }

    const chapters = await chapterRepository.listPublicByNovel(novelId, sort);

    return {
      message: '회차 목록 조회에 성공했습니다.',
      novel: {
        ...mapNovel(novel),
        episodes: novel.publishedChapterCount,
      },
      chapters: chapters.map((chapter) => mapChapterListItem(chapter)),
    };
  },

  async getPublicChapter(
    novelId: number,
    chapterNumber: number,
    user?: RequestUser | null
  ) {
    const chapter = await chapterRepository.findPublicByNovelAndNumber(
      novelId,
      chapterNumber
    );
    if (!chapter) {
      throw new NotFoundError('공개된 회차를 찾을 수 없습니다.');
    }

    const viewedChapter = await chapterRepository.incrementViewCounts(
      chapter.id,
      chapter.novelId
    );

    const isOwner =
      !!user &&
      (user.role === Role.ADMIN ||
        user.role === Role.SUPER_ADMIN ||
        user.id === viewedChapter.novel.authorId);
    const purchase = user
      ? await chapterRepository.findPurchase(user.id, viewedChapter.id)
      : null;
    const isUnlocked = viewedChapter.isFree || isOwner || !!purchase;
    const content = isUnlocked ? viewedChapter.content : '';

    return {
      message: '회차 상세 조회에 성공했습니다.',
      novel: {
        ...mapNovel(viewedChapter.novel),
        episodes: viewedChapter.novel.publishedChapterCount,
      },
      chapter: {
        ...mapChapterDetail(viewedChapter),
        content,
        isUnlocked,
        locked: !isUnlocked,
        canPurchase: !viewedChapter.isFree && !isOwner,
      },
      purchase: purchase
        ? {
            purchasedAt: purchase.createdAt,
            price: purchase.price,
            freeUsed: purchase.freeUsed,
            chargedUsed: purchase.chargedUsed,
          }
        : null,
      navigation: {
        previousNumber: chapterNumber > 1 ? chapterNumber - 1 : null,
        nextNumber:
          chapterNumber < viewedChapter.novel.publishedChapterCount
            ? chapterNumber + 1
            : null,
      },
    };
  },

  async purchaseChapter(user: RequestUser, chapterId: number) {
    const chapter = await chapterRepository.findManageById(chapterId);
    if (!chapter) {
      throw new NotFoundError('회차를 찾을 수 없습니다.');
    }

    if (chapter.deletedAt || chapter.status !== 'PUBLISHED' || !chapter.publishedAt) {
      throw new NotFoundError('구매 가능한 회차를 찾을 수 없습니다.');
    }

    if (chapter.isFree || chapter.price <= 0) {
      throw new ValidationError('무료 회차는 구매할 수 없습니다.');
    }

    if (canManageNovel(user, chapter.novel.authorId)) {
      throw new ValidationError('본인 작품은 구매할 수 없습니다.');
    }

    const profile = await chapterRepository.findPurchase(user.id, chapterId);
    if (profile) {
      return {
        message: '이미 구매한 회차입니다.',
        purchase: {
          purchasedAt: profile.createdAt,
          price: profile.price,
          freeUsed: profile.freeUsed,
          chargedUsed: profile.chargedUsed,
        },
      };
    }

    const buyer = await chapterRepository.findUserMoney(user.id);
    if (!buyer) {
      throw new NotFoundError('사용자를 찾을 수 없습니다.');
    }

    if (buyer.freeMoney + buyer.chargedMoney < chapter.price) {
      throw new ValidationError('머니가 부족합니다.');
    }

    const purchase = await chapterRepository.purchaseChapter(user.id, chapterId);

    return {
      message: '회차가 구매되었습니다.',
      purchase: {
        purchasedAt: purchase.createdAt,
        price: purchase.price,
        freeUsed: purchase.freeUsed,
        chargedUsed: purchase.chargedUsed,
      },
    };
  },

  async listManageChapters(user: RequestUser, novelId: number) {
    const novel = await chapterRepository.findNovelById(novelId);
    if (!novel) {
      throw new NotFoundError('작품을 찾을 수 없습니다.');
    }

    if (!canManageNovel(user, novel.authorId)) {
      throw new ForbiddenError('회차를 관리할 권한이 없습니다.');
    }

    const chapters = await chapterRepository.listManageByNovel(novelId);

    return {
      message: '작가용 회차 목록 조회에 성공했습니다.',
      novel: {
        id: novel.id,
        title: novel.title,
        authorId: novel.authorId,
      },
      chapters: chapters.map((chapter) => mapChapterListItem(chapter)),
    };
  },

  async getManageChapter(user: RequestUser, chapterId: number) {
    const chapter = await chapterRepository.findManageById(chapterId);
    if (!chapter) {
      throw new NotFoundError('회차를 찾을 수 없습니다.');
    }

    if (!canManageNovel(user, chapter.novel.authorId)) {
      throw new ForbiddenError('회차를 조회할 권한이 없습니다.');
    }

    return {
      message: '작가용 회차 상세 조회에 성공했습니다.',
      novel: mapNovel(chapter.novel),
      chapter: mapChapterDetail(chapter),
    };
  },

  async createChapter(user: RequestUser, novelId: number, input: CreateChapterInput) {
    const novel = await chapterRepository.findNovelById(novelId);
    if (!novel) {
      throw new NotFoundError('작품을 찾을 수 없습니다.');
    }

    if (!canManageNovel(user, novel.authorId)) {
      throw new ForbiddenError('회차를 생성할 권한이 없습니다.');
    }

    const chapter = await chapterRepository.createChapter(novelId, novel.authorId, input);

    if (chapter.status === 'PUBLISHED' && chapter.publishedAt) {
      await notificationService.createNovelNewChapterNotifications({
        novelId: chapter.novelId,
        authorId: chapter.authorId,
        novelTitle: chapter.novel.title,
        chapterNumber: chapter.number,
      });
    }

    return {
      message: '회차가 생성되었습니다.',
      novel: mapNovel(chapter.novel),
      chapter: mapChapterDetail(chapter),
    };
  },

  async updateChapter(user: RequestUser, chapterId: number, input: UpdateChapterInput) {
    const current = await chapterRepository.findManageById(chapterId);
    if (!current) {
      throw new NotFoundError('회차를 찾을 수 없습니다.');
    }

    if (!canManageNovel(user, current.novel.authorId)) {
      throw new ForbiddenError('회차를 수정할 권한이 없습니다.');
    }

    const chapter = await chapterRepository.updateChapter(chapterId, input);
    const becamePublished =
      (!current.publishedAt || current.status !== 'PUBLISHED') &&
      chapter.status === 'PUBLISHED' &&
      Boolean(chapter.publishedAt);

    if (becamePublished) {
      await notificationService.createNovelNewChapterNotifications({
        novelId: chapter.novelId,
        authorId: chapter.authorId,
        novelTitle: chapter.novel.title,
        chapterNumber: chapter.number,
      });
    }

    return {
      message: '회차가 수정되었습니다.',
      novel: mapNovel(chapter.novel),
      chapter: mapChapterDetail(chapter),
    };
  },

  async deleteChapter(user: RequestUser, chapterId: number) {
    const current = await chapterRepository.findManageById(chapterId);
    if (!current) {
      throw new NotFoundError('회차를 찾을 수 없습니다.');
    }

    if (!canManageNovel(user, current.novel.authorId)) {
      throw new ForbiddenError('회차를 삭제할 권한이 없습니다.');
    }

    await chapterRepository.deleteChapter(chapterId);

    return {
      message: '회차가 삭제되었습니다.',
    };
  },
};
