'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from '@/src/frontend/lib/router';
import {
  chapterManageApi,
  novelManageApi,
  type ChapterWritePayload,
  type ManagedNovel,
} from '@/src/frontend/lib/api';
import {
  CHAPTER_DRAFT_AUTO_SAVE_MS,
  CHAPTER_DRAFT_LIMIT,
  type ChapterDraft,
  clearChapterDrafts,
  deleteChapterDraft,
  listChapterDrafts,
  saveChapterDraft,
} from '@/src/frontend/lib/chapter-drafts';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import { ArrowLeft, Save, Trash2 } from 'lucide-react';

interface ChapterEditorProps {
  novelId: string;
  chapterId?: string;
}

export function ChapterEditor({ novelId, chapterId }: ChapterEditorProps) {
  const navigate = useNavigate();
  const parsedNovelId = Number(novelId);
  const parsedChapterId = chapterId ? Number(chapterId) : null;
  const mode = parsedChapterId ? 'edit' : 'create';
  const draftScope = useMemo(
    () => ({
      novelId: parsedNovelId,
      chapterId: parsedChapterId,
    }),
    [parsedNovelId, parsedChapterId]
  );
  const [novel, setNovel] = useState<ManagedNovel | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDraftDialogOpen, setIsDraftDialogOpen] = useState(false);
  const [drafts, setDrafts] = useState<ChapterDraft[]>([]);
  const [lastDraftSavedAt, setLastDraftSavedAt] = useState<string | null>(null);
  const [formData, setFormData] = useState<ChapterWritePayload>({
    title: '',
    content: '',
    summary: '',
    thumbnailImageUrl: '',
    isFree: true,
    price: 0,
    status: 'DRAFT',
  });
  const [scheduledAt, setScheduledAt] = useState('');
  const wordCount = useMemo(
    () => formData.content.replace(/\s+/g, '').length,
    [formData.content]
  );
  const isNoticeMode = false;
  const lastSavedSignatureRef = useRef('');

  const draftSignature = useMemo(
    () => JSON.stringify([formData.title.trim(), formData.content.trim()]),
    [formData.title, formData.content]
  );

  const formatDraftSavedAt = (value: string) =>
    new Intl.DateTimeFormat('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(value));

  const handleSaveDraft = (saveType: 'manual' | 'auto') => {
    const nextDrafts = saveChapterDraft({
      ...draftScope,
      title: formData.title,
      content: formData.content,
    });

    if (nextDrafts.length === 0) {
      return false;
    }

    lastSavedSignatureRef.current = draftSignature;
    setDrafts(nextDrafts);
    setLastDraftSavedAt(nextDrafts[0]?.savedAt ?? null);

    if (saveType === 'manual') {
      alert('임시저장되었습니다.');
    }

    return true;
  };

  const handleRestoreDraft = (draft: ChapterDraft) => {
    setFormData((current) => ({
      ...current,
      title: draft.title,
      content: draft.content,
    }));
    lastSavedSignatureRef.current = JSON.stringify([
      draft.title.trim(),
      draft.content.trim(),
    ]);
    setLastDraftSavedAt(draft.savedAt);
    setIsDraftDialogOpen(false);
  };

  const handleDeleteDraft = (draftId: string) => {
    const nextDrafts = deleteChapterDraft(draftScope, draftId);
    setDrafts(nextDrafts);
    setLastDraftSavedAt(nextDrafts[0]?.savedAt ?? null);
  };

  const handleClearDrafts = () => {
    if (!window.confirm('임시저장 글을 모두 삭제하시겠습니까?')) {
      return;
    }

    setDrafts(clearChapterDrafts(draftScope));
    setLastDraftSavedAt(null);
  };

  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      try {
        const novelResponse = await novelManageApi.getMine(parsedNovelId);
        if (cancelled) {
          return;
        }
        setNovel(novelResponse.novel);
        const nextDrafts = listChapterDrafts(draftScope);
        if (!cancelled) {
          setDrafts(nextDrafts);
        }

        if (parsedChapterId) {
          const chapterResponse = await chapterManageApi.getById(parsedChapterId);
          if (cancelled) {
            return;
          }
          setFormData({
            title: chapterResponse.chapter.title,
            content: chapterResponse.chapter.content,
            summary: chapterResponse.chapter.summary ?? '',
            thumbnailImageUrl: chapterResponse.chapter.thumbnailImageUrl ?? '',
            isFree: chapterResponse.chapter.isFree,
            price: chapterResponse.chapter.price,
            status: chapterResponse.chapter.status as ChapterWritePayload['status'],
            number: chapterResponse.chapter.number,
          });
          setScheduledAt(
            chapterResponse.chapter.scheduledAt
              ? chapterResponse.chapter.scheduledAt.slice(0, 16)
              : ''
          );
          lastSavedSignatureRef.current = JSON.stringify([
            chapterResponse.chapter.title.trim(),
            chapterResponse.chapter.content.trim(),
          ]);
        }
      } catch (error) {
        alert(error instanceof Error ? error.message : '회차 정보를 불러오지 못했습니다.');
        navigate('/my-novels');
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
  }, [draftScope, navigate, parsedChapterId, parsedNovelId]);

  useEffect(() => {
    if (isLoading) {
      return;
    }

    const timer = window.setInterval(() => {
      const hasContent =
        formData.title.trim().length > 0 || formData.content.trim().length > 0;
      if (!hasContent || lastSavedSignatureRef.current === draftSignature) {
        return;
      }

      handleSaveDraft('auto');
    }, CHAPTER_DRAFT_AUTO_SAVE_MS);

    return () => {
      window.clearInterval(timer);
    };
  }, [draftSignature, formData.content, formData.title, isLoading]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      const payload: ChapterWritePayload = {
        ...formData,
        summary: formData.summary?.trim() || undefined,
        thumbnailImageUrl: formData.thumbnailImageUrl?.trim() || undefined,
        scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
      };

      if (mode === 'create') {
        await chapterManageApi.create(parsedNovelId, payload);
      } else {
        await chapterManageApi.update(parsedChapterId!, payload);
      }

      alert(mode === 'create' ? '회차가 생성되었습니다.' : '회차가 수정되었습니다.');
      navigate(`/my-novels/${parsedNovelId}/chapters`);
    } catch (error) {
      alert(error instanceof Error ? error.message : '회차 저장에 실패했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading || !novel) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center text-muted-foreground">
        회차 편집기를 불러오는 중입니다.
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-8">
        <Link
          to={`/my-novels/${parsedNovelId}/chapters`}
          className="inline-flex items-center gap-3 text-4xl font-bold tracking-[-0.03em] text-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-7 w-7" />
          {novel.title}
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="border-b border-border">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-8">
              <button
                type="button"
                className={`border-b-2 px-1 pb-3 text-2xl font-bold transition-colors ${
                  !isNoticeMode
                    ? 'border-primary text-foreground'
                    : 'border-transparent text-muted-foreground'
                }`}
              >
                연재글 쓰기
              </button>
              <button
                type="button"
                className={`border-b-2 px-1 pb-3 text-2xl font-bold transition-colors ${
                  isNoticeMode
                    ? 'border-primary text-foreground'
                    : 'border-transparent text-muted-foreground'
                }`}
              >
                공지글 쓰기
              </button>
            </div>
            <button
              type="button"
              onClick={() => setIsDraftDialogOpen(true)}
              className="text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
            >
              임시저장 글{' '}
              <span className="text-base font-extrabold text-[#d21f3c]">
                {drafts.length}
              </span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card px-5 py-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <input
              type="text"
              value={formData.title}
              onChange={(event) =>
                setFormData((current) => ({
                  ...current,
                  title: event.target.value,
                }))
              }
              className="w-full bg-transparent text-lg text-foreground outline-none placeholder:text-muted-foreground"
              placeholder="소제목을 입력해 주세요. (최대 60자 까지 입력가능)"
              maxLength={60}
              required
            />
            <button
              type="button"
              className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
            >
              최근 소재목
              <span className="text-base">⌄</span>
            </button>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          회차 번호는 자동으로 생성됩니다. 소제목에 회차 번호를 입력하면 중복 표기될 수 있습니다.
        </p>

        <div className="bg-card border border-border rounded-2xl p-6 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <label className="text-lg font-bold text-foreground">
              본문{' '}
              <span className="ml-2 text-[1.65rem] font-extrabold text-foreground">
                {wordCount.toLocaleString()}자
              </span>
            </label>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <button type="button" className="transition-colors hover:text-foreground">
                붙여넣기
              </button>
              <button type="button" className="transition-colors hover:text-foreground">
                복사
              </button>
            </div>
          </div>
          <textarea
            value={formData.content}
            onChange={(event) =>
              setFormData((current) => ({
                ...current,
                content: event.target.value,
              }))
            }
            rows={24}
            className="w-full px-4 py-4 bg-input border border-border rounded-xl text-foreground focus:outline-none focus:border-primary resize-y leading-7"
            placeholder="본문을 입력해 주세요."
            required
          />
          <div className="mt-6 rounded-xl border border-dashed border-border bg-muted/35 px-5 py-4 text-sm leading-7 text-muted-foreground">
            <p className="mb-2 font-semibold text-foreground/70">[주의사항 안내]</p>
            <p>1. 한글 기준으로 자연스럽게 읽히는 문단 길이를 유지하는 편이 좋습니다.</p>
            <p>2. 제목 또는 본문이 입력되면 5분 간격으로 자동 임시저장됩니다.</p>
            <p>3. 임시저장 글은 7일 뒤 자동 삭제되며, 최대 10개까지 보관됩니다.</p>
            <p>4. 그림/삽화 등록은 이미지 1장당 1MB 이하 JPG, PNG 파일로 등록 가능합니다.</p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-foreground">
              총 글자수{' '}
              <span className="font-extrabold text-[#d21f3c]">
                {wordCount.toLocaleString()}
              </span>{' '}
              자
            </span>
            <div className="flex items-center gap-4">
              {lastDraftSavedAt ? (
                <span className="text-xs text-muted-foreground">
                  최근 임시저장 {formatDraftSavedAt(lastDraftSavedAt)}
                </span>
              ) : null}
              <button
                type="button"
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                그림/삽화 업로드
              </button>
            </div>
          </div>
          <div className="grid gap-3 text-sm text-muted-foreground">
            <label className="inline-flex items-center gap-3">
              <input type="checkbox" className="h-4 w-4 rounded border-border" defaultChecked />
              공지사항 댓글 허용
            </label>
            <label className="inline-flex items-center gap-3">
              <input type="checkbox" className="h-4 w-4 rounded border-border" />
              비밀설정
            </label>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate(`/my-novels/${parsedNovelId}/chapters`)}
            className="rounded-lg border border-border px-6 py-3 text-foreground transition-colors hover:bg-muted"
          >
            돌아가기
          </button>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-lg border border-border px-6 py-3 text-foreground transition-colors hover:bg-muted"
            >
              미리보기
            </button>
            <button
              type="button"
              onClick={() => handleSaveDraft('manual')}
              className="rounded-lg border border-border px-6 py-3 text-foreground transition-colors hover:bg-muted"
            >
              임시저장
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              onClick={() =>
                setFormData((current) => ({
                  ...current,
                  status: 'PUBLISHED',
                  isFree: true,
                  price: 0,
                }))
              }
              className="inline-flex items-center gap-2 rounded-lg bg-foreground px-6 py-3 text-background transition-colors hover:bg-foreground/90 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {isSubmitting ? '저장 중...' : '등록'}
            </button>
          </div>
        </div>
      </form>

      <Dialog open={isDraftDialogOpen} onOpenChange={setIsDraftDialogOpen}>
        <DialogContent className="max-w-4xl rounded-[32px] px-8 py-8 sm:px-10">
          <DialogHeader className="gap-4 text-center sm:text-center">
            <DialogTitle className="text-4xl font-bold tracking-[-0.03em] text-foreground">
              임시저장 글
            </DialogTitle>
            <DialogDescription className="text-lg text-muted-foreground">
              5분 간격으로 자동 저장되며, 7일이 지난 글은 삭제됩니다. (최대 {CHAPTER_DRAFT_LIMIT}개)
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={handleClearDrafts}
              disabled={drafts.length === 0}
              className="rounded-xl border border-border px-5 py-3 text-base font-semibold text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
            >
              전체삭제
            </button>
          </div>

          <div className="max-h-[60vh] overflow-y-auto rounded-[28px] border border-border bg-card">
            {drafts.length === 0 ? (
              <div className="px-8 py-20 text-center text-base text-muted-foreground">
                저장된 임시저장 글이 없습니다.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {drafts.map((draft) => (
                  <div
                    key={draft.id}
                    className="flex items-start justify-between gap-6 px-8 py-7 transition-colors hover:bg-muted/50"
                  >
                    <button
                      type="button"
                      onClick={() => handleRestoreDraft(draft)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-[2rem] font-semibold tracking-[-0.03em] text-foreground">
                        {draft.title}
                      </p>
                      <p className="mt-2 text-xl text-muted-foreground">
                        {formatDraftSavedAt(draft.savedAt)}
                      </p>
                      <p className="mt-5 line-clamp-3 whitespace-pre-wrap text-base leading-7 text-muted-foreground">
                        {draft.content.trim() || '본문이 비어 있습니다.'}
                      </p>
                    </button>
                    <div className="flex shrink-0 flex-col items-end gap-4">
                      <span className="text-sm font-semibold text-[#d21f3c]">
                        {draft.wordCount.toLocaleString()}자
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteDraft(draft.id)}
                        className="rounded-xl border border-border p-3 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        aria-label="임시저장 글 삭제"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
