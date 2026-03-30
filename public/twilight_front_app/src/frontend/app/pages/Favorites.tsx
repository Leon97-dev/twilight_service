'use client';

import { useEffect, useState } from 'react';
import { Link } from '@/src/frontend/lib/router';
import { BookMarked, Heart, Bookmark } from 'lucide-react';
import {
  novelManageApi,
  type FavoriteNovel,
} from '@/src/frontend/lib/api';
import { getNovelCoverSrc } from '@/src/frontend/lib/cover';

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('ko-KR');

const FavoriteSection = ({
  title,
  icon,
  novels,
  emptyText,
}: {
  title: string;
  icon: React.ReactNode;
  novels: FavoriteNovel[];
  emptyText: string;
}) => (
  <section className="rounded-2xl border border-border bg-card shadow-sm">
    <div className="flex items-center gap-3 border-b border-border px-6 py-5">
      {icon}
      <h2 className="text-2xl font-bold text-foreground">{title}</h2>
      <span className="text-sm font-semibold text-muted-foreground">
        {novels.length}개
      </span>
    </div>

    {novels.length > 0 ? (
      <div className="divide-y divide-border">
        {novels.map((novel) => (
          <Link
            key={`${novel.source}-${novel.id}`}
            to={`/novel/${novel.id}`}
            className="flex gap-5 px-6 py-5 transition-colors hover:bg-muted/10"
          >
            <img
              src={getNovelCoverSrc(novel.title, novel.cover)}
              alt={novel.title}
              className="h-36 w-24 rounded-xl object-cover shadow-sm"
            />
            <div className="min-w-0 flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-primary/30 bg-primary/15 px-2.5 py-1 text-xs font-semibold text-primary">
                  {novel.genre}
                </span>
                <span className="rounded-md border border-border bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                  {novel.status === 'completed' ? '완결' : '연재'}
                </span>
              </div>
              <h3 className="text-2xl font-bold text-foreground">{novel.title}</h3>
              <p className="mt-1 text-sm font-medium text-muted-foreground">
                {novel.author}
              </p>
              <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted-foreground">
                {novel.description || '작품 소개가 아직 등록되지 않았습니다.'}
              </p>
              <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted-foreground">
                <span>조회수 {novel.views.toLocaleString()}</span>
                <span>좋아요 {novel.likes.toLocaleString()}</span>
                <span>공개 회차 {novel.episodes}화</span>
                <span>{formatDate(novel.addedAt)} 추가</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    ) : (
      <div className="px-6 py-16 text-center text-muted-foreground">
        {emptyText}
      </div>
    )}
  </section>
);

export function Favorites() {
  const [likedNovels, setLikedNovels] = useState<FavoriteNovel[]>([]);
  const [bookmarkedNovels, setBookmarkedNovels] = useState<FavoriteNovel[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadFavorites = async () => {
      try {
        const response = await novelManageApi.listFavorites();
        if (cancelled) return;
        setLikedNovels(response.likedNovels);
        setBookmarkedNovels(response.bookmarkedNovels);
      } catch (error) {
        if (!cancelled) {
          alert(error instanceof Error ? error.message : '선호작을 불러오지 못했습니다.');
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadFavorites();

    return () => {
      cancelled = true;
    };
  }, []);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-muted-foreground">
        선호작을 불러오는 중입니다.
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <div className="mb-2 flex items-center gap-3">
          <BookMarked className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold text-foreground">선호작</h1>
        </div>
        <p className="text-muted-foreground">
          좋아요하거나 북마크한 작품을 한 곳에서 확인하세요.
        </p>
      </div>

      <div className="space-y-6">
        <FavoriteSection
          title="좋아요한 작품"
          icon={<Heart className="h-6 w-6 text-[#ff4466]" />}
          novels={likedNovels}
          emptyText="아직 좋아요한 작품이 없습니다."
        />
        <FavoriteSection
          title="북마크한 작품"
          icon={<Bookmark className="h-6 w-6 text-[#f5b400]" />}
          novels={bookmarkedNovels}
          emptyText="아직 북마크한 작품이 없습니다."
        />
      </div>
    </div>
  );
}
