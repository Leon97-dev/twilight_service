'use client';

import { useEffect, useState } from 'react';
import { Link } from '@/src/frontend/lib/router';
import {
  BookOpen,
  Plus,
  Eye,
  Heart,
  Edit,
  Trash2,
  MessageCircle,
  BarChart3,
} from 'lucide-react';
import { novelManageApi, type ManagedNovel } from '@/src/frontend/lib/api';
import { getNovelCoverSrc } from '@/src/frontend/lib/cover';

const getScheduleText = (novel: ManagedNovel) => {
  if (novel.serialSchedule.type === 'daily') {
    return '매일';
  }

  if (novel.serialSchedule.type === 'weekly' && novel.serialSchedule.days.length > 0) {
    return novel.serialSchedule.days.join(' ');
  }

  return '자유';
};

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('ko-KR');

const getMonetizationLabel = (type: ManagedNovel['monetizationType']) =>
  type === 'PAID' ? '유료 웹소설' : '무료 웹소설';

const getVisibilityLabel = (visibility: ManagedNovel['visibility']) => {
  switch (visibility) {
    case 'PUBLIC':
      return '공개';
    case 'UNLISTED':
      return '링크 공개';
    case 'PRIVATE':
      return '비공개';
    default:
      return visibility;
  }
};

const getSerialStatusLabel = (status: ManagedNovel['status']) => {
  switch (status) {
    case 'DRAFT':
      return '초안';
    case 'ONGOING':
      return '연재중';
    case 'HIATUS':
      return '휴재';
    case 'COMPLETED':
      return '완결';
    case 'HIDDEN':
      return '숨김';
    default:
      return status;
  }
};

export function MyNovels() {
  const [novels, setNovels] = useState<ManagedNovel[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadNovels = async () => {
      try {
        const response = await novelManageApi.listMine();
        if (!cancelled) {
          setNovels(response.novels);
        }
      } catch (error) {
        if (!cancelled) {
          alert(error instanceof Error ? error.message : '내 작품을 불러오지 못했습니다.');
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    loadNovels();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleDelete = async (novelId: number) => {
    if (!window.confirm('정말로 이 작품을 삭제하시겠습니까?')) {
      return;
    }

    try {
      await novelManageApi.remove(novelId);
      setNovels((current) => current.filter((novel) => novel.id !== novelId));
    } catch (error) {
      alert(error instanceof Error ? error.message : '작품 삭제에 실패했습니다.');
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-muted-foreground">
        내 작품을 불러오는 중입니다.
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <BookOpen className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold text-foreground">내 작품</h1>
          </div>
          <p className="text-muted-foreground">내가 작성한 소설을 관리하세요</p>
        </div>
        <Link
          to="/create-novel"
          className="flex items-center gap-2 px-6 py-3 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-lg transition-colors shadow-lg shadow-primary/30"
        >
          <Plus className="w-5 h-5" />
          새 작품 등록
        </Link>
      </div>

      {novels.length > 0 ? (
        <div className="overflow-hidden rounded-[28px] border border-border bg-card shadow-sm">
          <div className="grid grid-cols-4 gap-4 border-b border-border bg-muted/35 px-8 py-5 text-sm font-semibold text-muted-foreground">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-primary" />
              총 작품 {novels.length}
            </div>
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-accent" />
              총 조회수 {novels.reduce((sum, novel) => sum + novel.views, 0).toLocaleString()}
            </div>
            <div className="flex items-center gap-2">
              <Heart className="h-4 w-4 text-[#ff4466]" />
              총 좋아요 {novels.reduce((sum, novel) => sum + novel.likes, 0).toLocaleString()}
            </div>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#78E3FD]" />
              총 회차 {novels.reduce((sum, novel) => sum + novel.chapterCount, 0)}
            </div>
          </div>

          <div className="divide-y divide-border">
          {novels.map((novel) => (
            <div
              key={novel.id}
              className="px-8 py-7 transition-colors hover:bg-muted/10"
            >
              <div className="flex gap-8">
                <img
                  src={getNovelCoverSrc(novel.title, novel.coverImageUrl)}
                  alt={novel.title}
                  className="h-72 w-52 flex-shrink-0 rounded-2xl object-cover shadow-sm"
                />
                <div className="flex-1">
                  <div className="mb-4 flex items-start justify-between gap-6">
                    <div className="min-w-0 flex-1">
                      <p className="mb-2 text-xl font-semibold text-muted-foreground">
                        {getMonetizationLabel(novel.monetizationType)} &gt; {novel.genre}
                      </p>
                      <div className="mb-3 flex items-center gap-3">
                        <span className="rounded-md bg-muted px-3 py-1 text-lg font-semibold text-muted-foreground">
                          {getVisibilityLabel(novel.visibility)}
                        </span>
                        <Link
                          to={`/my-novels/${novel.id}/chapters`}
                          className="group/link inline-flex items-center text-4xl font-bold text-foreground transition-colors hover:text-primary"
                        >
                          {novel.title}
                        </Link>
                      </div>
                      <p className="mb-4 text-2xl font-semibold text-muted-foreground">
                        작가 {novel.author.name}
                      </p>
                      <div className="mb-5 flex flex-wrap gap-2">
                        {novel.tags.length > 0 ? (
                          novel.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-xl border border-border bg-background px-4 py-2 text-lg font-medium text-foreground"
                            >
                              #{tag}
                            </span>
                          ))
                        ) : (
                          <span className="rounded-xl border border-border bg-background px-4 py-2 text-lg font-medium text-foreground">
                            #{novel.genre}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mb-6 grid grid-cols-2 gap-4 rounded-2xl bg-muted/50 px-6 py-5 text-lg text-muted-foreground lg:grid-cols-4">
                    <div>
                      <p className="mb-2 font-semibold">조회수 : {novel.views.toLocaleString()}</p>
                      <p>작품 등록일 : {formatDate(novel.createdAt)}</p>
                    </div>
                    <div>
                      <p className="mb-2 font-semibold">선호작수 : {novel.bookmarks.toLocaleString()}</p>
                      <p>최근 연재일 : {novel.updatedAt ? formatDate(novel.updatedAt) : '-'}</p>
                    </div>
                    <div>
                      <p className="mb-2 font-semibold">좋아요 : {novel.likes.toLocaleString()}</p>
                      <p>연재수 : {novel.chapterCount}화 · {getSerialStatusLabel(novel.status)}</p>
                    </div>
                    <div>
                      <p className="mb-2 font-semibold">댓글수 : {novel.comments.toLocaleString()}</p>
                      <p>연재주기 : {getScheduleText(novel)}</p>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-20 bg-card border border-border rounded-2xl">
          <BookOpen className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground text-lg mb-4">
            아직 작성한 작품이 없습니다
          </p>
          <Link
            to="/create-novel"
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-lg transition-colors shadow-lg shadow-primary/30"
          >
            <Plus className="w-5 h-5" />
            첫 작품 작성하기
          </Link>
        </div>
      )}
    </div>
  );
}
