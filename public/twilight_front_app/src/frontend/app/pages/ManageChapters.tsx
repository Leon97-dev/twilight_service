'use client';

import { useEffect, useState } from 'react';
import { Link, useNavigate } from '@/src/frontend/lib/router';
import {
  chapterManageApi,
  novelManageApi,
  type ChapterListItem,
  type ManagedNovel,
} from '@/src/frontend/lib/api';
import { getNovelCoverSrc } from '@/src/frontend/lib/cover';
import {
  BookOpen,
  Plus,
  Edit,
  ArrowUpDown,
  Eye,
  Heart,
  MessageCircle,
  Network,
  FileText,
  BarChart3,
  Download,
  Bell,
  ChevronRight,
  Settings,
} from 'lucide-react';

interface ManageChaptersProps {
  novelId: string;
}

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('ko-KR');

export function ManageChapters({ novelId }: ManageChaptersProps) {
  const navigate = useNavigate();
  const parsedNovelId = Number(novelId);
  const [novel, setNovel] = useState<ManagedNovel | null>(null);
  const [chapters, setChapters] = useState<ChapterListItem[]>([]);
  const [chapterSort, setChapterSort] = useState<'latest' | 'oldest'>('latest');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      try {
        const [novelResponse, chapterResponse] = await Promise.all([
          novelManageApi.getMine(parsedNovelId),
          chapterManageApi.listByNovel(parsedNovelId),
        ]);

        if (cancelled) {
          return;
        }

        setNovel(novelResponse.novel);
        setChapters(chapterResponse.chapters);
      } catch (error) {
        if (!cancelled) {
          alert(error instanceof Error ? error.message : '회차 정보를 불러오지 못했습니다.');
          navigate('/my-novels');
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    loadData();

    return () => {
      cancelled = true;
    };
  }, [parsedNovelId, navigate]);

  const handleDelete = async (chapterId: number) => {
    if (!window.confirm('이 회차를 삭제하시겠습니까?')) {
      return;
    }

    try {
      await chapterManageApi.remove(chapterId);
      setChapters((current) => current.filter((chapter) => chapter.id !== chapterId));
    } catch (error) {
      alert(error instanceof Error ? error.message : '회차 삭제에 실패했습니다.');
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 text-center text-muted-foreground">
        회차 관리 정보를 불러오는 중입니다.
      </div>
    );
  }

  if (!novel) {
    return null;
  }

  const scheduleText =
    novel.serialSchedule.type === 'daily'
      ? '매일'
      : novel.serialSchedule.type === 'weekly' && novel.serialSchedule.days.length > 0
        ? novel.serialSchedule.days.join(' ')
        : '자유';

  const monetizationLabel =
    novel.monetizationType === 'PAID' ? '유료 웹소설' : '무료 웹소설';

  const statusText =
    novel.status === 'DRAFT'
      ? '초안'
      : novel.status === 'ONGOING'
        ? '연재중'
        : novel.status === 'HIATUS'
          ? '휴재'
          : novel.status === 'COMPLETED'
            ? '완결'
            : novel.status === 'HIDDEN'
              ? '숨김'
              : novel.status;

  const visibilityText =
    novel.visibility === 'PUBLIC'
      ? '공개'
      : novel.visibility === 'UNLISTED'
        ? '링크 공개'
        : '비공개';

  const sortedChapters = [...chapters].sort((a, b) =>
    chapterSort === 'latest' ? b.number - a.number : a.number - b.number
  );

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-8 rounded-[28px] border border-border bg-card p-8 shadow-sm">
        <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
          <div className="flex flex-col gap-4">
            <img
              src={getNovelCoverSrc(novel.title, novel.coverImageUrl)}
              alt={novel.title}
              className="h-80 w-60 rounded-[26px] object-cover shadow-sm"
            />
            <Link
              to={`/my-novels/${novel.id}/chapters/new`}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-4 text-lg font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Edit className="h-5 w-5" />
              연재글 쓰기
            </Link>
          </div>

          <div className="min-w-0">
            <div className="mb-6 flex flex-wrap items-center gap-3 text-lg font-semibold text-muted-foreground">
              <span>{monetizationLabel}</span>
              <span>&gt;</span>
              <span>{novel.genre}</span>
              <span className="rounded-full bg-muted px-3 py-1 text-base font-semibold text-foreground">
                {visibilityText}
              </span>
              <span className="rounded-full bg-primary/10 px-3 py-1 text-base font-semibold text-primary">
                {statusText}
              </span>
            </div>

            <h1 className="mb-3 text-5xl font-bold tracking-[-0.04em] text-foreground">
              {novel.title}
            </h1>
            <p className="mb-8 text-2xl font-semibold text-muted-foreground">
              작가 {novel.author.name}
            </p>

            <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-border bg-muted/25 px-5 py-4">
                <p className="mb-2 text-sm font-semibold text-muted-foreground">조회수</p>
                <p className="inline-flex items-center gap-2 text-2xl font-bold text-foreground">
                  <Eye className="h-5 w-5 text-primary" />
                  {novel.views.toLocaleString()}
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-muted/25 px-5 py-4">
                <p className="mb-2 text-sm font-semibold text-muted-foreground">연재수</p>
                <p className="inline-flex items-center gap-2 text-2xl font-bold text-foreground">
                  <BookOpen className="h-5 w-5 text-primary" />
                  {novel.chapterCount}
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-muted/25 px-5 py-4">
                <p className="mb-2 text-sm font-semibold text-muted-foreground">좋아요</p>
                <p className="inline-flex items-center gap-2 text-2xl font-bold text-foreground">
                  <Heart className="h-5 w-5 text-primary" />
                  {novel.likes.toLocaleString()}
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-muted/25 px-5 py-4">
                <p className="mb-2 text-sm font-semibold text-muted-foreground">댓글</p>
                <p className="inline-flex items-center gap-2 text-2xl font-bold text-foreground">
                  <MessageCircle className="h-5 w-5 text-primary" />
                  {novel.comments.toLocaleString()}
                </p>
              </div>
            </div>

            <div className="grid gap-4 xl:grid-cols-[210px_minmax(0,1fr)]">
              <button
                type="button"
                className="inline-flex min-h-[74px] items-center justify-center gap-2 rounded-2xl border border-border bg-background px-5 py-4 text-lg font-semibold text-foreground transition-colors hover:bg-muted"
              >
                <FileText className="h-5 w-5" />
                공지글 쓰기
              </button>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <Link
                  to={`/my-novels/${novel.id}/edit`}
                  className="inline-flex min-h-[74px] items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-muted px-4 py-4 text-base font-semibold text-foreground transition-colors hover:bg-muted/80"
                >
                  <Settings className="h-5 w-5" />
                  작품 정보 수정
                </Link>
                <button
                  type="button"
                  className="inline-flex min-h-[74px] items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-muted px-4 py-4 text-base font-semibold text-foreground transition-colors hover:bg-muted/80"
                >
                  <Download className="h-5 w-5" />
                  작품 내려받기
                </button>
                <button
                  type="button"
                  className="inline-flex min-h-[74px] items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-muted px-4 py-4 text-base font-semibold text-foreground transition-colors hover:bg-muted/80"
                >
                  <Bell className="h-5 w-5" />
                  선호작 알림 보내기
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-10 rounded-[28px] border border-border bg-card p-8 shadow-sm">
        <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-foreground">상세 정보</h2>
            <p className="mt-2 text-base text-muted-foreground">
              작품 정보와 운영용 메타데이터를 여기서 확인합니다.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3 lg:justify-end">
            <Link
              to={`/character-graph?novelId=${novel.id}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary/10 px-5 py-3 text-lg font-semibold text-primary transition-colors hover:bg-primary/15 dark:bg-primary/20 dark:text-[#a78bfa] dark:hover:bg-primary/30"
            >
              <Network className="h-5 w-5" />
              관계도 보기
              <ChevronRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary/10 px-5 py-3 text-lg font-semibold text-primary transition-colors hover:bg-primary/15 dark:bg-primary/20 dark:text-[#a78bfa] dark:hover:bg-primary/30"
            >
              <BarChart3 className="h-5 w-5" />
              작품 통계 보기
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          {novel.tags.length > 0 ? (
            novel.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-xl border border-border bg-background px-4 py-2 text-base font-medium text-foreground"
              >
                #{tag}
              </span>
            ))
          ) : (
            <span className="rounded-xl border border-border bg-background px-4 py-2 text-base font-medium text-foreground">
              #{novel.genre}
            </span>
          )}
        </div>

        <p className="mb-6 text-lg leading-8 text-muted-foreground">
          {novel.description || novel.summary}
        </p>

        <div className="grid grid-cols-2 gap-4 rounded-2xl bg-muted/35 px-6 py-5 text-base text-muted-foreground lg:grid-cols-4">
          <div>
            <p className="mb-2 font-semibold text-foreground">작품 등록일</p>
            <p>{formatDate(novel.createdAt)}</p>
          </div>
          <div>
            <p className="mb-2 font-semibold text-foreground">최근 업데이트</p>
            <p>{novel.updatedAt ? formatDate(novel.updatedAt) : '-'}</p>
          </div>
          <div>
            <p className="mb-2 font-semibold text-foreground">공개 상태</p>
            <p>{visibilityText}</p>
          </div>
          <div>
            <p className="mb-2 font-semibold text-foreground">연재 상태</p>
            <p>{statusText}</p>
          </div>
          <div>
            <p className="mb-2 font-semibold text-foreground">연재 주기</p>
            <p>{scheduleText}</p>
          </div>
        </div>
      </div>

      <div className="mb-6 flex items-center gap-10 border-b border-border text-2xl font-semibold text-muted-foreground">
        <button type="button" className="border-b-4 border-foreground pb-5 text-foreground">
          연재글 {chapters.length}
        </button>
        <button type="button" className="pb-5">
          작가공지 0
        </button>
        <button type="button" className="pb-5">
          댓글 0
        </button>
      </div>

      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="rounded-lg border border-border bg-background px-5 py-3 text-xl font-medium text-foreground transition-colors hover:bg-muted"
          >
            선택 삭제
          </button>
          <button
            type="button"
            onClick={() =>
              setChapterSort((current) => (current === 'latest' ? 'oldest' : 'latest'))
            }
            className="rounded-lg border border-border bg-background px-5 py-3 text-xl font-medium text-foreground transition-colors hover:bg-muted"
          >
            <span className="inline-flex items-center gap-2">
              <ArrowUpDown className="h-5 w-5" />
              {chapterSort === 'latest' ? '최신화부터' : '1화부터'}
            </span>
          </button>
        </div>
        <div className="rounded-lg border border-border bg-background px-5 py-3 text-xl font-medium text-foreground">
          30개씩 보기
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="grid grid-cols-[64px_64px_minmax(300px,2.6fr)_72px_120px_120px_100px_120px] gap-4 border-b border-border bg-muted/40 px-6 py-5 text-lg font-semibold text-foreground">
          <span />
          <span>번호</span>
          <span>제목</span>
          <span>수정</span>
          <span>날짜</span>
          <span>전체 조회</span>
          <span>추천</span>
          <span>글자수</span>
        </div>

        {sortedChapters.length > 0 ? (
          <div className="divide-y divide-border">
            {sortedChapters.map((chapter) => (
              <div
                key={chapter.id}
                className="grid grid-cols-[64px_64px_minmax(300px,2.6fr)_72px_120px_120px_100px_120px] items-center gap-4 px-6 py-6"
              >
                <div className="flex justify-center">
                  <input type="checkbox" className="h-6 w-6 rounded border-border" />
                </div>
                <div className="pl-1 text-left text-2xl font-bold text-muted-foreground">
                  {chapter.number}
                </div>
                <div>
                  <Link
                    to={`/episode/${novel.id}/${chapter.number}`}
                    className="flex items-center gap-3 pr-6 text-2xl font-semibold text-foreground transition-colors hover:text-primary"
                  >
                    <span className="rounded-full border border-border px-3 py-1 text-lg font-medium text-muted-foreground">
                      {chapter.isFree ? '무료' : '유료'}
                    </span>
                    {chapter.title}
                  </Link>
                </div>
                <div className="flex justify-center">
                  <Link
                    to={`/my-novels/${novel.id}/chapters/${chapter.id}/edit`}
                    className="inline-flex rounded-lg border border-border bg-background p-2 text-foreground transition-colors hover:bg-muted"
                  >
                    <Edit className="h-5 w-5" />
                  </Link>
                </div>
                <div className="text-xl text-muted-foreground">
                  {chapter.publishedAt
                    ? new Date(chapter.publishedAt).toLocaleDateString('ko-KR')
                    : '발행 전'}
                </div>
                <div className="text-center text-xl text-muted-foreground">
                  {chapter.views.toLocaleString()}
                </div>
                <div className="text-center text-xl text-primary">
                  {chapter.likes.toLocaleString()}
                </div>
                <div className="text-xl text-muted-foreground">
                  {Math.max(1, Math.round(chapter.number * 2.5))}쪽
                  <br />
                  {chapter.title.length + 5400}자
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <BookOpen className="w-14 h-14 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">아직 작성된 회차가 없습니다.</p>
            <Link
              to={`/my-novels/${novel.id}/chapters/new`}
              className="inline-flex items-center gap-2 px-5 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              첫 회차 작성
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
