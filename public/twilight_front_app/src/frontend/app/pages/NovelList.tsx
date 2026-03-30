'use client';

import { Link, useSearchParams } from '@/src/frontend/lib/router';
import { useEffect, useState } from 'react';
import { genres as fallbackGenres } from '../data/mockData';
import { NovelCard } from '../components/NovelCard';
import { Filter, Grid, List } from 'lucide-react';
import { publicNovelApi, type PublicNovel } from '@/src/frontend/lib/api';
import { getNovelCoverSrc } from '@/src/frontend/lib/cover';

interface NovelListProps {
  initialGenre?: string;
  initialSort?: string;
}

export function NovelList({
  initialGenre = '',
  initialSort = 'popular',
}: NovelListProps) {
  const [, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [genres, setGenres] = useState<string[]>(fallbackGenres);
  const [novelList, setNovelList] = useState<PublicNovel[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const selectedGenre = initialGenre;
  const sortBy = initialSort as 'popular' | 'likes' | 'recent';

  useEffect(() => {
    let cancelled = false;

    const loadNovels = async () => {
      try {
        const [homeResponse, listResponse] = await Promise.all([
          publicNovelApi.home(),
          publicNovelApi.list({
            ...(selectedGenre ? { genre: selectedGenre } : {}),
            sort: sortBy,
          }),
        ]);

        if (cancelled) {
          return;
        }

        setLoadError(null);
        setGenres(homeResponse.genres.length > 0 ? homeResponse.genres : fallbackGenres);
        setNovelList(listResponse.novels);
      } catch {
        if (cancelled) {
          return;
        }
        setLoadError('공개 작품 목록을 불러오지 못했습니다.');
        setNovelList([]);
      }
    };

    loadNovels();

    return () => {
      cancelled = true;
    };
  }, [selectedGenre, sortBy]);

  const handleGenreChange = (genre: string) => {
    if (genre) {
      setSearchParams({ genre, sort: sortBy });
      return;
    }

    setSearchParams({ sort: sortBy });
  };

  const handleSortChange = (sort: string) => {
    if (selectedGenre) {
      setSearchParams({ genre: selectedGenre, sort });
      return;
    }

    setSearchParams({ sort });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">
          {selectedGenre || '전체 작품'}
        </h1>
        <p className="text-muted-foreground">총 {novelList.length}개의 작품</p>
      </div>

      {loadError ? (
        <div className="mb-8 rounded-2xl border border-[#f1b7c0] bg-[#fff4f6] px-6 py-4 text-sm font-medium text-[#a61b37]">
          {loadError}
        </div>
      ) : null}

      <div className="mb-8 space-y-4">
        <div className="bg-card border border-border rounded-xl p-4 shadow">
          <div className="flex items-center gap-2 mb-3">
            <Filter className="w-5 h-5 text-primary" />
            <h3 className="text-foreground font-semibold">장르 필터</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => handleGenreChange('')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                !selectedGenre
                  ? 'bg-primary text-primary-foreground shadow-md'
                  : 'bg-muted text-foreground hover:bg-muted/80'
              }`}
            >
              전체
            </button>
            {genres.map((genre) => (
              <button
                key={genre}
                onClick={() => handleGenreChange(genre)}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  selectedGenre === genre
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'bg-muted text-foreground hover:bg-muted/80'
                }`}
              >
                {genre}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground text-sm">정렬:</span>
            <select
              value={sortBy}
              onChange={(event) => handleSortChange(event.target.value)}
              className="px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:border-primary"
            >
              <option value="popular">인기순</option>
              <option value="likes">좋아요순</option>
              <option value="recent">최신순</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'grid'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card text-muted-foreground hover:text-foreground'
              }`}
            >
              <Grid className="w-5 h-5" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'list'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card text-muted-foreground hover:text-foreground'
              }`}
            >
              <List className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {novelList.map((novel) => (
            <NovelCard key={novel.id} novel={novel} />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {novelList.map((novel) => (
            <Link
              key={novel.id}
              to={`/novel/${novel.id}`}
              className="flex gap-4 bg-card border border-border rounded-xl p-4 hover:border-primary/50 transition-colors group shadow"
            >
              <img
                src={getNovelCoverSrc(novel.title, novel.cover)}
                alt={novel.title}
                className="w-24 h-32 object-cover rounded-lg flex-shrink-0"
              />
              <div className="flex-1">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="text-foreground font-semibold text-lg group-hover:text-primary transition-colors">
                      {novel.title}
                    </h3>
                    <p className="text-muted-foreground text-sm mt-1">{novel.author}</p>
                  </div>
                  {novel.status === 'completed' && (
                    <span className="px-2 py-1 bg-green-500 text-white text-xs font-semibold rounded">
                      완결
                    </span>
                  )}
                </div>
                <p className="text-muted-foreground text-sm line-clamp-2 mb-3">
                  {novel.description}
                </p>
                <div className="flex items-center gap-4 text-sm">
                  <span className="px-2 py-1 bg-primary/20 text-primary rounded border border-primary/30">
                    {novel.genre}
                  </span>
                  <span className="text-muted-foreground">
                    조회 {(novel.views / 1000).toFixed(0)}K
                  </span>
                  <span className="text-muted-foreground">
                    좋아요 {(novel.likes / 1000).toFixed(1)}K
                  </span>
                  <span className="text-muted-foreground">EP.{novel.episodes}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {novelList.length === 0 && (
        <div className="text-center py-20">
          <p className="text-muted-foreground text-lg">해당하는 작품이 없습니다.</p>
        </div>
      )}
    </div>
  );
}
