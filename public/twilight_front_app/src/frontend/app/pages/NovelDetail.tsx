'use client';

import { useEffect, useState } from 'react';
import { Link } from '@/src/frontend/lib/router';
import {
  Eye,
  Heart,
  BookOpen,
  Share2,
  Bookmark,
  Calendar,
} from 'lucide-react';
import {
  chapterApi,
  likeApi,
  publicNovelApi,
  type ChapterListItem,
  type ChapterNovel,
  type PublicNovel,
} from '@/src/frontend/lib/api';
import { getNovelCoverSrc } from '@/src/frontend/lib/cover';
import { novels, episodes } from '../data/mockData';
import { comments as mockComments } from '../data/mockData';

interface NovelDetailProps {
  id: string;
}

const formatDate = (value: string | null | undefined, fallback: string) => {
  if (!value) {
    return fallback;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return fallback;
  }

  return date.toLocaleDateString('ko-KR');
};

export function NovelDetail({ id }: NovelDetailProps) {
  const parsedNovelId = Number(id);
  const fallbackNovel = novels.find((novel) => novel.id === parsedNovelId);
  const fallbackEpisodes = episodes.filter((episode) => episode.novelId === parsedNovelId);
  const [novel, setNovel] = useState<PublicNovel | null>(null);
  const [novelEpisodes, setNovelEpisodes] = useState<ChapterListItem[]>([]);
  const [sort, setSort] = useState<'latest' | 'oldest'>('latest');
  const [isLoading, setIsLoading] = useState(true);
  const [novelLikeState, setNovelLikeState] = useState({
    liked: false,
    likeCount: 0,
  });
  const [isBookmarked, setIsBookmarked] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadNovel = async () => {
      setIsLoading(true);

      try {
        const [novelResponse, chapterResponse] = await Promise.all([
          publicNovelApi.getById(parsedNovelId),
          chapterApi.listPublicByNovel(parsedNovelId, sort),
        ]);
        if (cancelled) {
          return;
        }
        setNovel(novelResponse.novel);
        setNovelEpisodes(chapterResponse.chapters);
        setNovelLikeState({
          liked: false,
          likeCount: novelResponse.novel.likes,
        });
      } catch {
        if (cancelled) {
          return;
        }
        setNovel(null);
        setNovelEpisodes([]);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    if (Number.isNaN(parsedNovelId)) {
      setIsLoading(false);
      return () => {
        cancelled = true;
      };
    }

    loadNovel();

    return () => {
      cancelled = true;
    };
  }, [parsedNovelId, sort]);

  const displayNovel = novel
    ? {
        id: novel.id,
        title: novel.title,
        author: novel.author,
        genre: novel.genre || '웹소설',
        status: novel.status === 'completed' ? 'completed' : 'serializing',
        description: novel.description || '작품 소개가 아직 등록되지 않았습니다.',
        cover: getNovelCoverSrc(novel.title, novel.cover || fallbackNovel?.cover),
        views: novel.views,
        likes: novel.likes,
        episodes: novel.episodes,
        serialSchedule: novel.serialSchedule,
      }
    : fallbackNovel;

  const displayEpisodes = novel
    ? novelEpisodes.map((chapter) => ({
        id: chapter.id,
        novelId: chapter.novelId,
        number: chapter.number,
        title: chapter.title,
        comments: chapter.comments,
        publishedAt: formatDate(
          chapter.publishedAt,
          formatDate(chapter.createdAt, '')
        ),
        views: chapter.views,
        likes: chapter.likes,
      }))
    : fallbackEpisodes.map((episode) => ({
        ...episode,
        comments: mockComments.filter(
          (comment) =>
            comment.novelId === episode.novelId &&
            comment.episodeNumber === episode.number
        ).length,
      }));

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <p className="text-gray-400 text-xl">작품 정보를 불러오는 중입니다.</p>
      </div>
    );
  }

  if (!displayNovel) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <p className="text-gray-400 text-xl">작품을 찾을 수 없습니다.</p>
        <Link
          to="/novels"
          className="text-[#34F6F2] hover:text-[#78E3FD] mt-4 inline-block"
        >
          작품 목록으로 돌아가기
        </Link>
      </div>
    );
  }

  const getScheduleText = () => {
    if (displayNovel.serialSchedule.type === 'daily') {
      return '매일 연재';
    }
    if (
      displayNovel.serialSchedule.type === 'weekly' &&
      displayNovel.serialSchedule.days
    ) {
      return `${displayNovel.serialSchedule.days.join(', ')} 연재`;
    }
    return '자유 연재';
  };

  const handleToggleNovelLike = async () => {
    if (!displayNovel) {
      return;
    }

    try {
      const response = await likeApi.toggleNovel(displayNovel.id);
      setNovelLikeState({
        liked: response.liked,
        likeCount: response.likeCount,
      });
    } catch (error) {
      alert(error instanceof Error ? error.message : '좋아요 처리에 실패했습니다.');
    }
  };

  const handleToggleNovelBookmark = async () => {
    if (!displayNovel) {
      return;
    }

    try {
      const response = await likeApi.toggleNovelBookmark(displayNovel.id);
      setIsBookmarked(response.bookmarked);
    } catch (error) {
      alert(error instanceof Error ? error.message : '북마크 처리에 실패했습니다.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="bg-card border border-border rounded-2xl overflow-hidden mb-8 shadow-lg">
        <div className="grid grid-cols-[170px,minmax(0,1fr)] items-start gap-8 p-6 max-sm:grid-cols-1">
          <div className="w-full max-w-[170px] max-sm:mx-auto">
            <div className="overflow-hidden rounded-xl border border-border/70 bg-muted/30 shadow-lg">
              <img
                src={displayNovel.cover}
                alt={displayNovel.title}
                className="aspect-[400/572] w-full object-cover"
              />
            </div>
          </div>

          <div className="flex min-h-full flex-col">
            <div className="mb-5">
              <div className="mb-3 flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-1 bg-primary/20 text-primary rounded text-sm border border-primary/30">
                  {displayNovel.genre}
                </span>
                {displayNovel.status === 'completed' ? (
                  <span className="px-2.5 py-1 bg-green-500 text-white rounded text-sm font-semibold">
                    완결
                  </span>
                ) : (
                  <span className="px-2.5 py-1 bg-orange-500/20 text-orange-400 rounded text-sm font-semibold flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {getScheduleText()}
                  </span>
                )}
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-foreground mb-2">
                {displayNovel.title}
              </h1>
              <p className="text-lg font-medium text-muted-foreground">
                {displayNovel.author}
              </p>
            </div>

            <div className="grid gap-3 rounded-xl border border-border/70 bg-muted/25 p-4 sm:grid-cols-3 mb-5">
              <span className="flex items-center gap-1.5">
                <Eye className="w-4 h-4" />
                {displayNovel.views.toLocaleString()}
              </span>
              <span className="flex items-center gap-1.5">
                <Heart className="w-4 h-4" />
                {(novel ? novelLikeState.likeCount : displayNovel.likes).toLocaleString()}
              </span>
              <span className="flex items-center gap-1.5">
                <BookOpen className="w-4 h-4" />
                {displayNovel.episodes}화
              </span>
            </div>

            <p className="text-sm leading-7 text-muted-foreground mb-6 max-w-3xl">
              {displayNovel.description}
            </p>

            <div className="mt-auto flex flex-wrap gap-2">
              <Link
                to={`/episode/${displayNovel.id}/1`}
                className="min-w-[220px] flex-1 flex items-center justify-center gap-2 px-5 py-3 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-lg transition-colors text-sm shadow-lg shadow-primary/30"
              >
                <BookOpen className="w-4 h-4" />
                첫 화부터 읽기
              </Link>
              <button
                onClick={handleToggleNovelLike}
                className={`px-5 py-3 font-semibold rounded-lg transition-colors text-sm ${
                  novelLikeState.liked
                    ? 'bg-red-500/15 text-red-500 border border-red-500/30'
                    : 'bg-muted hover:bg-muted/80 text-foreground'
                }`}
              >
                <Heart
                  className={`w-4 h-4 ${
                    novelLikeState.liked ? 'fill-current' : ''
                  }`}
                />
              </button>
              <button
                onClick={handleToggleNovelBookmark}
                className={`px-5 py-3 font-semibold rounded-lg transition-colors text-sm ${
                  isBookmarked
                    ? 'bg-amber-400/20 text-amber-500 border border-amber-400/40'
                    : 'bg-muted hover:bg-muted/80 text-foreground'
                }`}
              >
                <Bookmark
                  className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`}
                />
              </button>
              <button className="px-5 py-3 bg-muted hover:bg-muted/80 text-foreground font-semibold rounded-lg transition-colors text-sm">
                <Share2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-lg">
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h2 className="text-2xl font-bold text-foreground">에피소드</h2>
          <div className="flex items-center gap-4">
            <select
              value={sort}
              onChange={(event) =>
                setSort(event.target.value as 'latest' | 'oldest')
              }
              className="px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:border-primary"
            >
              <option value="latest">최신순</option>
              <option value="oldest">오래된순</option>
            </select>
          </div>
        </div>

        <div className="p-4">
          {displayEpisodes.length > 0 ? (
            <div className="space-y-2">
              {displayEpisodes.map((episode) => (
                <Link
                  key={episode.id}
                  to={`/episode/${displayNovel.id}/${episode.number}`}
                  className="flex items-center justify-between p-4 bg-muted/30 hover:bg-muted/60 border border-border hover:border-primary/50 rounded-lg transition-all group"
                >
                  <div className="flex items-center gap-4">
                    <span className="text-2xl font-bold text-primary">
                      {episode.number}
                    </span>
                    <div>
                      <h3 className="flex items-center gap-2 text-foreground font-semibold group-hover:text-primary transition-colors">
                        {episode.title}
                        {episode.comments > 0 ? (
                          <span className="text-sm font-bold text-[#ff6a1a]">
                            +{episode.comments}
                          </span>
                        ) : null}
                      </h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        {episode.publishedAt}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Eye className="w-4 h-4" />
                      {episode.views.toLocaleString()}
                    </span>
                    <span className="flex items-center gap-1">
                      <Heart className="w-4 h-4" />
                      {episode.likes.toLocaleString()}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              아직 공개된 회차가 없습니다.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
