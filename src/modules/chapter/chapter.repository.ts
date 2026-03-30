import {
  ChapterStatus,
  NovelStatus,
  NovelVisibility,
  Prisma,
} from '@prisma/client';
import prisma from '../../config/prisma.js';
import type {
  CreateChapterInput,
  UpdateChapterInput,
} from './chapter.validator.js';

const chapterInclude = {
  author: {
    select: {
      id: true,
      name: true,
      nickName: true,
      profileImageUrl: true,
    },
  },
  novel: {
    select: {
      id: true,
      title: true,
      summary: true,
      description: true,
      coverImageUrl: true,
      authorId: true,
      status: true,
      visibility: true,
      serialScheduleType: true,
      serialScheduleDays: true,
      chapterCount: true,
      publishedChapterCount: true,
      likeCount: true,
      viewCount: true,
      ageRating: true,
      author: {
        select: {
          id: true,
          name: true,
          nickName: true,
        },
      },
    },
  },
} satisfies Prisma.ChapterInclude;

export type ChapterEntity = Prisma.ChapterGetPayload<{
  include: typeof chapterInclude;
}>;

const novelSummarySelect = {
  id: true,
  authorId: true,
  title: true,
  summary: true,
  description: true,
  coverImageUrl: true,
  status: true,
  visibility: true,
  serialScheduleType: true,
  serialScheduleDays: true,
  chapterCount: true,
  publishedChapterCount: true,
  likeCount: true,
  viewCount: true,
  ageRating: true,
  author: {
    select: {
      id: true,
      name: true,
      nickName: true,
    },
  },
} satisfies Prisma.NovelSelect;

export type NovelSummaryEntity = Prisma.NovelGetPayload<{
  select: typeof novelSummarySelect;
}>;

const chapterListSelect = {
  id: true,
  novelId: true,
  number: true,
  title: true,
  summary: true,
  isFree: true,
  price: true,
  publishedAt: true,
  createdAt: true,
  updatedAt: true,
  likeCount: true,
  commentCount: true,
  viewCount: true,
  status: true,
} satisfies Prisma.ChapterSelect;

export type ChapterListEntity = Prisma.ChapterGetPayload<{
  select: typeof chapterListSelect;
}>;

const countContentLength = (content: string) => content.replace(/\s+/g, '').length;

const zeroExpiredFreeMoneyTx = async (
  tx: Prisma.TransactionClient,
  userId: number
) => {
  const now = new Date();
  await tx.freeMoneyGrant.updateMany({
    where: {
      userId,
      remainingAmount: { gt: 0 },
      expiresAt: { lte: now },
    },
    data: {
      remainingAmount: 0,
    },
  });
};

const getActiveFreeMoneyTotalTx = async (
  tx: Prisma.TransactionClient,
  userId: number
) => {
  const now = new Date();
  const aggregate = await tx.freeMoneyGrant.aggregate({
    where: {
      userId,
      remainingAmount: { gt: 0 },
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    _sum: {
      remainingAmount: true,
    },
  });

  return aggregate._sum.remainingAmount ?? 0;
};

const buildUpdateData = (
  input: UpdateChapterInput,
  current?: { publishedAt: Date | null }
): Prisma.ChapterUpdateInput => {
  const status = input.status;
  const scheduledAt =
    input.scheduledAt === undefined
      ? undefined
      : input.scheduledAt === null
        ? null
        : new Date(input.scheduledAt);
  const shouldPublish =
    status === ChapterStatus.PUBLISHED && (!current || current.publishedAt === null);

  const data: Prisma.ChapterUpdateInput = {
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.content !== undefined
      ? {
          content: input.content,
          wordCount: countContentLength(input.content),
        }
      : {}),
    ...(input.summary !== undefined ? { summary: input.summary || null } : {}),
    ...(input.thumbnailImageUrl !== undefined
      ? { thumbnailImageUrl: input.thumbnailImageUrl || null }
      : {}),
    ...(input.isFree !== undefined ? { isFree: input.isFree } : {}),
    ...(input.price !== undefined
      ? { price: input.isFree === false ? input.price : 0 }
      : input.isFree === true
        ? { price: 0 }
        : {}),
    ...(status !== undefined ? { status } : {}),
    ...(input.number !== undefined ? { number: input.number } : {}),
    ...(scheduledAt !== undefined ? { scheduledAt } : {}),
  };

  if (status === ChapterStatus.PUBLISHED) {
    data.publishedAt = shouldPublish ? new Date() : current?.publishedAt ?? new Date();
    if (scheduledAt !== undefined) {
      data.scheduledAt = null;
    }
  }

  return data;
};

const buildCreateData = (
  novelId: number,
  authorId: number,
  nextNumber: number,
  input: CreateChapterInput
): Prisma.ChapterUncheckedCreateInput => {
  const status = input.status ?? ChapterStatus.DRAFT;
  const scheduledAt = input.scheduledAt ? new Date(input.scheduledAt) : null;
  const publishedAt = status === ChapterStatus.PUBLISHED ? new Date() : null;

  return {
    novelId,
    authorId,
    title: input.title,
    content: input.content,
    number: input.number ?? nextNumber,
    summary: input.summary || null,
    thumbnailImageUrl: input.thumbnailImageUrl || null,
    wordCount: countContentLength(input.content),
    isFree: input.isFree ?? true,
    price: input.isFree === false ? (input.price ?? 100) : 0,
    status,
    scheduledAt: status === ChapterStatus.SCHEDULED ? scheduledAt : null,
    publishedAt,
  };
};

const recalculateNovelStats = async (tx: Prisma.TransactionClient, novelId: number) => {
  const [chapterCount, published] = await Promise.all([
    tx.chapter.count({
      where: {
        novelId,
        deletedAt: null,
      },
    }),
    tx.chapter.findMany({
      where: {
        novelId,
        deletedAt: null,
        status: ChapterStatus.PUBLISHED,
        publishedAt: { not: null },
      },
      select: { publishedAt: true },
      orderBy: { publishedAt: 'desc' },
    }),
  ]);

  await tx.novel.update({
    where: { id: novelId },
    data: {
      chapterCount,
      publishedChapterCount: published.length,
      lastChapterPublishedAt: published[0]?.publishedAt ?? null,
    },
  });
};

export const chapterRepository = {
  findNovelById(novelId: number) {
    return prisma.novel.findFirst({
      where: { id: novelId, deletedAt: null },
      select: novelSummarySelect,
    });
  },

  listPublicByNovel(novelId: number, sort: 'latest' | 'oldest') {
    return prisma.chapter.findMany({
      where: {
        novelId,
        deletedAt: null,
        status: ChapterStatus.PUBLISHED,
        publishedAt: { not: null },
        novel: {
          deletedAt: null,
          visibility: { in: [NovelVisibility.PUBLIC, NovelVisibility.UNLISTED] },
          status: { not: NovelStatus.HIDDEN },
        },
      },
      select: chapterListSelect,
      orderBy: { number: sort === 'latest' ? 'desc' : 'asc' },
    });
  },

  listManageByNovel(novelId: number) {
    return prisma.chapter.findMany({
      where: {
        novelId,
        deletedAt: null,
      },
      select: chapterListSelect,
      orderBy: { number: 'asc' },
    });
  },

  findPurchase(userId: number, chapterId: number) {
    return prisma.chapterPurchase.findUnique({
      where: {
        userId_chapterId: {
          userId,
          chapterId,
        },
      },
    });
  },

  findUserMoney(userId: number) {
    return prisma.$transaction(async (tx) => {
      await zeroExpiredFreeMoneyTx(tx, userId);
      const freeMoney = await getActiveFreeMoneyTotalTx(tx, userId);

      return tx.user.update({
        where: { id: userId },
        data: { freeMoney },
        select: {
          chargedMoney: true,
          freeMoney: true,
        },
      });
    });
  },

  findPublicByNovelAndNumber(novelId: number, chapterNumber: number) {
    return prisma.chapter.findFirst({
      where: {
        novelId,
        number: chapterNumber,
        deletedAt: null,
        status: ChapterStatus.PUBLISHED,
        publishedAt: { not: null },
        novel: {
          deletedAt: null,
          visibility: { in: [NovelVisibility.PUBLIC, NovelVisibility.UNLISTED] },
          status: { not: NovelStatus.HIDDEN },
        },
      },
      include: chapterInclude,
    });
  },

  findManageById(chapterId: number) {
    return prisma.chapter.findFirst({
      where: {
        id: chapterId,
        deletedAt: null,
      },
      include: chapterInclude,
    });
  },

  async incrementViewCounts(chapterId: number, novelId: number) {
    return prisma.$transaction(async (tx) => {
      const chapter = await tx.chapter.update({
        where: { id: chapterId },
        data: { viewCount: { increment: 1 } },
        include: chapterInclude,
      });

      await tx.novel.update({
        where: { id: novelId },
        data: { viewCount: { increment: 1 } },
      });

      return chapter;
    });
  },

  async purchaseChapter(userId: number, chapterId: number) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.chapterPurchase.findUnique({
        where: {
          userId_chapterId: {
            userId,
            chapterId,
          },
        },
      });

      if (existing) {
        return existing;
      }

      const chapter = await tx.chapter.findUniqueOrThrow({
        where: { id: chapterId },
        select: {
          id: true,
          novelId: true,
          price: true,
        },
      });

      const user = await tx.user.findUniqueOrThrow({
        where: { id: userId },
        select: {
          chargedMoney: true,
        },
      });

      await zeroExpiredFreeMoneyTx(tx, userId);
      const grants = await tx.freeMoneyGrant.findMany({
        where: {
          userId,
          remainingAmount: { gt: 0 },
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        select: {
          id: true,
          remainingAmount: true,
        },
        orderBy: [{ expiresAt: 'asc' }, { createdAt: 'asc' }],
      });

      let remainingPrice = chapter.price;
      let freeUsed = 0;

      for (const grant of grants) {
        if (remainingPrice <= 0) break;

        const used = Math.min(grant.remainingAmount, remainingPrice);
        if (used <= 0) continue;

        await tx.freeMoneyGrant.update({
          where: { id: grant.id },
          data: {
            remainingAmount: { decrement: used },
          },
        });

        freeUsed += used;
        remainingPrice -= used;
      }

      const chargedUsed = remainingPrice;
      const nextFreeMoney = await getActiveFreeMoneyTotalTx(tx, userId);

      await tx.user.update({
        where: { id: userId },
        data: {
          freeMoney: nextFreeMoney,
          chargedMoney: { decrement: chargedUsed },
        },
      });

      return tx.chapterPurchase.create({
        data: {
          userId,
          novelId: chapter.novelId,
          chapterId: chapter.id,
          price: chapter.price,
          freeUsed,
          chargedUsed,
        },
      });
    });
  },

  async createChapter(novelId: number, authorId: number, input: CreateChapterInput) {
    return prisma.$transaction(async (tx) => {
      const lastChapter = await tx.chapter.findFirst({
        where: { novelId },
        select: { number: true },
        orderBy: { number: 'desc' },
      });

      const chapter = await tx.chapter.create({
        data: buildCreateData(novelId, authorId, (lastChapter?.number ?? 0) + 1, input),
        include: chapterInclude,
      });

      await recalculateNovelStats(tx, novelId);
      return chapter;
    });
  },

  async updateChapter(chapterId: number, input: UpdateChapterInput) {
    return prisma.$transaction(async (tx) => {
      const current = await tx.chapter.findUniqueOrThrow({
        where: { id: chapterId },
        select: { novelId: true, publishedAt: true },
      });

      const chapter = await tx.chapter.update({
        where: { id: chapterId },
        data: buildUpdateData(input, {
          publishedAt: current.publishedAt,
        }),
        include: chapterInclude,
      });

      await recalculateNovelStats(tx, current.novelId);
      return chapter;
    });
  },

  async deleteChapter(chapterId: number) {
    return prisma.$transaction(async (tx) => {
      const current = await tx.chapter.findUniqueOrThrow({
        where: { id: chapterId },
        select: { novelId: true },
      });

      await tx.chapter.update({
        where: { id: chapterId },
        data: { deletedAt: new Date() },
      });

      await recalculateNovelStats(tx, current.novelId);
    });
  },
};
