import { Prisma, Role } from '@prisma/client';
import prisma from '../../config/prisma.js';
import type {
  CreateNovelInput,
  PublicNovelListQuery,
  UpdateNovelInput,
} from './novel.validator.js';

const manageNovelInclude = {
  author: {
    select: {
      id: true,
      name: true,
      nickName: true,
    },
  },
  genres: {
    include: {
      genre: true,
    },
  },
  tags: {
    select: {
      name: true,
    },
  },
  _count: {
    select: {
      chapters: {
        where: {
          deletedAt: null,
        },
      },
      likes: true,
    },
  },
} satisfies Prisma.NovelInclude;

export type ManageNovelEntity = Prisma.NovelGetPayload<{
  include: typeof manageNovelInclude;
}>;

const publicNovelInclude = {
  author: {
    select: {
      id: true,
      name: true,
      nickName: true,
    },
  },
  genres: {
    include: {
      genre: true,
    },
  },
} satisfies Prisma.NovelInclude;

export type PublicNovelEntity = Prisma.NovelGetPayload<{
  include: typeof publicNovelInclude;
}>;

const favoriteNovelWhere: Prisma.NovelWhereInput = {
  deletedAt: null,
  visibility: { in: ['PUBLIC', 'UNLISTED'] },
  status: { in: ['ONGOING', 'HIATUS', 'COMPLETED'] },
};

const favoriteNovelLikeInclude = {
  novel: {
    include: publicNovelInclude,
  },
} satisfies Prisma.NovelLikeInclude;

const favoriteNovelBookmarkInclude = {
  novel: {
    include: publicNovelInclude,
  },
} satisfies Prisma.NovelBookmarkInclude;

export type FavoriteNovelLikeEntity = Prisma.NovelLikeGetPayload<{
  include: typeof favoriteNovelLikeInclude;
}>;

export type FavoriteNovelBookmarkEntity = Prisma.NovelBookmarkGetPayload<{
  include: typeof favoriteNovelBookmarkInclude;
}>;

const slugify = (title: string) => {
  const normalized = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9가-힣\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  return normalized || 'novel';
};

const createUniqueSlug = async (title: string, excludeId?: number) => {
  const baseSlug = slugify(title);

  for (let index = 0; index < 50; index += 1) {
    const slug = index === 0 ? baseSlug : `${baseSlug}-${index + 1}`;
    const existing = await prisma.novel.findFirst({
      where: {
        slug,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
      select: { id: true },
    });

    if (!existing) {
      return slug;
    }
  }

  throw new Error('작품 슬러그를 생성하지 못했습니다.');
};

const buildSummary = (description: string) => description.trim().slice(0, 120);

const normalizePublicationState = <
  T extends {
    status?: CreateNovelInput['status'] | UpdateNovelInput['status'];
    visibility?: CreateNovelInput['visibility'] | UpdateNovelInput['visibility'];
  },
>(
  input: T
) => {
  const visibility = input.visibility;
  const status = input.status;

  if (visibility !== 'PRIVATE' && status === 'DRAFT') {
    return {
      ...input,
      status: 'ONGOING' as const,
    };
  }

  return input;
};

const connectGenre = async (tx: Prisma.TransactionClient, genreName: string) => {
  const slug = slugify(genreName);

  const genre = await tx.genre.upsert({
    where: {
      id: (
        await tx.genre.findFirst({
          where: {
            OR: [{ slug }, { name: genreName }],
          },
          select: { id: true },
        })
      )?.id ?? -1,
    },
    update: {
      name: genreName,
      slug,
    },
    create: {
      name: genreName,
      slug,
    },
  });

  return genre.id;
};

const syncGenresAndTags = async (
  tx: Prisma.TransactionClient,
  novelId: number,
  genreName: string,
  tags: string[]
) => {
  const genreId = await connectGenre(tx, genreName);

  await tx.novelGenre.deleteMany({
    where: { novelId },
  });
  await tx.novelTag.deleteMany({
    where: { novelId },
  });

  await tx.novelGenre.create({
    data: {
      novelId,
      genreId,
    },
  });

  if (tags.length > 0) {
    await tx.novelTag.createMany({
      data: tags.map((tag) => ({
        novelId,
        name: tag,
      })),
      skipDuplicates: true,
    });
  }
};

const buildCreateData = (
  authorId: number,
  slug: string,
  input: CreateNovelInput
): Prisma.NovelUncheckedCreateInput => {
  const normalized = normalizePublicationState(input);

  return {
  authorId,
  slug,
  title: normalized.title,
  summary: buildSummary(normalized.description),
  description: normalized.description,
  coverImageUrl: normalized.coverImageUrl || null,
  status: normalized.status,
  visibility: normalized.visibility,
  serialScheduleType: normalized.serialScheduleType,
  serialScheduleDays:
    normalized.serialScheduleType === 'WEEKLY' ? normalized.serialScheduleDays : [],
  isCompleted: normalized.status === 'COMPLETED',
  ageRating: normalized.ageRating,
  publishedAt: normalized.status === 'DRAFT' ? null : new Date(),
  completedAt: normalized.status === 'COMPLETED' ? new Date() : null,
  };
};

const buildUpdateData = (
  slug: string | undefined,
  input: UpdateNovelInput
): Prisma.NovelUpdateInput => {
  const normalized = normalizePublicationState(input);
  const data: Prisma.NovelUpdateInput = {
    ...(slug ? { slug } : {}),
    ...(normalized.title !== undefined ? { title: normalized.title } : {}),
    ...(normalized.description !== undefined
      ? {
          description: normalized.description,
          summary: buildSummary(normalized.description),
        }
      : {}),
    ...(normalized.coverImageUrl !== undefined
      ? { coverImageUrl: normalized.coverImageUrl || null }
      : {}),
    ...(normalized.status !== undefined
      ? {
          status: normalized.status,
          isCompleted: normalized.status === 'COMPLETED',
          completedAt: normalized.status === 'COMPLETED' ? new Date() : null,
        }
      : {}),
    ...(normalized.visibility !== undefined ? { visibility: normalized.visibility } : {}),
    ...(normalized.serialScheduleType !== undefined
      ? { serialScheduleType: normalized.serialScheduleType }
      : {}),
    ...(normalized.serialScheduleDays !== undefined
      ? {
          serialScheduleDays:
            normalized.serialScheduleType === 'WEEKLY' ||
            normalized.serialScheduleDays.length > 0
              ? normalized.serialScheduleDays
              : [],
        }
      : {}),
    ...(normalized.ageRating !== undefined ? { ageRating: normalized.ageRating } : {}),
  };

  if (normalized.status !== undefined && normalized.status !== 'DRAFT') {
    data.publishedAt = new Date();
  }

  return data;
};

export const novelRepository = {
  listMine(userId: number, role: Role) {
    return prisma.novel.findMany({
      where:
        role === Role.ADMIN || role === Role.SUPER_ADMIN
          ? { deletedAt: null }
          : { authorId: userId, deletedAt: null },
      include: manageNovelInclude,
      orderBy: { updatedAt: 'desc' },
    });
  },

  listPublic(query: PublicNovelListQuery) {
    const orderBy =
      query.sort === 'likes'
        ? { likeCount: 'desc' as const }
        : query.sort === 'recent'
          ? { publishedAt: 'desc' as const }
          : { viewCount: 'desc' as const };

    return prisma.novel.findMany({
      where: {
        deletedAt: null,
        visibility: { in: ['PUBLIC', 'UNLISTED'] },
        status: { in: ['ONGOING', 'HIATUS', 'COMPLETED'] },
        ...(query.genre
          ? {
              genres: {
                some: {
                  genre: {
                    name: query.genre,
                  },
                },
              },
            }
          : {}),
      },
      include: publicNovelInclude,
      orderBy,
    });
  },

  listHomeSections() {
    const where: Prisma.NovelWhereInput = {
      deletedAt: null,
      visibility: { in: ['PUBLIC', 'UNLISTED'] },
      status: { in: ['ONGOING', 'HIATUS', 'COMPLETED'] },
    };

    return Promise.all([
      prisma.novel.findMany({
        where,
        include: publicNovelInclude,
        orderBy: { viewCount: 'desc' },
        take: 6,
      }),
      prisma.novel.findMany({
        where,
        include: publicNovelInclude,
        orderBy: { updatedAt: 'desc' },
        take: 6,
      }),
      prisma.novel.findMany({
        where,
        include: publicNovelInclude,
        orderBy: { likeCount: 'desc' },
        take: 10,
      }),
      prisma.genre.findMany({
        orderBy: { name: 'asc' },
      }),
    ]);
  },

  findPublicById(novelId: number) {
    return prisma.novel.findFirst({
      where: {
        id: novelId,
        deletedAt: null,
        visibility: { in: ['PUBLIC', 'UNLISTED'] },
        status: { in: ['ONGOING', 'HIATUS', 'COMPLETED'] },
      },
      include: publicNovelInclude,
    });
  },

  listLikedByUser(userId: number) {
    return prisma.novelLike.findMany({
      where: {
        userId,
        novel: favoriteNovelWhere,
      },
      include: favoriteNovelLikeInclude,
      orderBy: { createdAt: 'desc' },
    });
  },

  listBookmarkedByUser(userId: number) {
    return prisma.novelBookmark.findMany({
      where: {
        userId,
        novel: favoriteNovelWhere,
      },
      include: favoriteNovelBookmarkInclude,
      orderBy: { createdAt: 'desc' },
    });
  },

  findManageById(novelId: number) {
    return prisma.novel.findFirst({
      where: {
        id: novelId,
        deletedAt: null,
      },
      include: manageNovelInclude,
    });
  },

  async createNovel(userId: number, input: CreateNovelInput) {
    const slug = await createUniqueSlug(input.title);

    return prisma.$transaction(async (tx) => {
      const novel = await tx.novel.create({
        data: buildCreateData(userId, slug, input),
        include: manageNovelInclude,
      });

      await syncGenresAndTags(tx, novel.id, input.genre, input.tags);

      return tx.novel.findUniqueOrThrow({
        where: { id: novel.id },
        include: manageNovelInclude,
      });
    });
  },

  async updateNovel(novelId: number, input: UpdateNovelInput) {
    const slug =
      input.title !== undefined ? await createUniqueSlug(input.title, novelId) : undefined;

    return prisma.$transaction(async (tx) => {
      await tx.novel.update({
        where: { id: novelId },
        data: buildUpdateData(slug, input),
      });

      if (input.genre !== undefined || input.tags !== undefined) {
        const current = await tx.novel.findUniqueOrThrow({
          where: { id: novelId },
          include: {
            genres: {
              include: { genre: true },
            },
            tags: true,
          },
        });

        await syncGenresAndTags(
          tx,
          novelId,
          input.genre ?? current.genres[0]?.genre.name ?? '기타',
          input.tags ?? current.tags.map((tag) => tag.name)
        );
      }

      return tx.novel.findUniqueOrThrow({
        where: { id: novelId },
        include: manageNovelInclude,
      });
    });
  },

  deleteNovel(novelId: number) {
    return prisma.novel.update({
      where: { id: novelId },
      data: {
        deletedAt: new Date(),
        visibility: 'PRIVATE',
      },
      include: manageNovelInclude,
    });
  },
};
