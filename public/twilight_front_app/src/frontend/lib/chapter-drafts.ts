'use client';

const STORAGE_KEY = 'twilight:chapter-drafts:v1';

export const CHAPTER_DRAFT_AUTO_SAVE_MS = 5 * 60 * 1000;
export const CHAPTER_DRAFT_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
export const CHAPTER_DRAFT_LIMIT = 10;

export type ChapterDraft = {
  id: string;
  novelId: number;
  chapterId: number | null;
  title: string;
  content: string;
  savedAt: string;
  expiresAt: string;
  wordCount: number;
};

type DraftScope = {
  novelId: number;
  chapterId: number | null;
};

type SaveChapterDraftInput = DraftScope & {
  title: string;
  content: string;
};

const isDraftRecord = (value: unknown): value is ChapterDraft => {
  if (!value || typeof value !== 'object') return false;

  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    typeof record.novelId === 'number' &&
    (typeof record.chapterId === 'number' || record.chapterId === null) &&
    typeof record.title === 'string' &&
    typeof record.content === 'string' &&
    typeof record.savedAt === 'string' &&
    typeof record.expiresAt === 'string' &&
    typeof record.wordCount === 'number'
  );
};

const parseStoredDrafts = () => {
  if (typeof window === 'undefined') return [] as ChapterDraft[];

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(isDraftRecord);
  } catch {
    return [];
  }
};

const persistDrafts = (drafts: ChapterDraft[]) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(drafts));
};

const isSameScope = (draft: ChapterDraft, scope: DraftScope) =>
  draft.novelId === scope.novelId && draft.chapterId === scope.chapterId;

const cleanupDrafts = (drafts: ChapterDraft[]) => {
  const now = Date.now();
  return drafts
    .filter((draft) => new Date(draft.expiresAt).getTime() > now)
    .sort(
      (left, right) =>
        new Date(right.savedAt).getTime() - new Date(left.savedAt).getTime()
    );
};

const buildDraftId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export const listChapterDrafts = (scope: DraftScope) => {
  const cleaned = cleanupDrafts(parseStoredDrafts());
  persistDrafts(cleaned);
  return cleaned.filter((draft) => isSameScope(draft, scope));
};

export const saveChapterDraft = (input: SaveChapterDraftInput) => {
  const title = input.title.trim();
  const content = input.content.trim();
  if (!title && !content) {
    return listChapterDrafts(input);
  }

  const now = new Date();
  const nextDraft: ChapterDraft = {
    id: buildDraftId(),
    novelId: input.novelId,
    chapterId: input.chapterId,
    title: title || '제목 없는 임시저장 글',
    content: input.content,
    savedAt: now.toISOString(),
    expiresAt: new Date(
      now.getTime() + CHAPTER_DRAFT_RETENTION_MS
    ).toISOString(),
    wordCount: input.content.replace(/\s+/g, '').length,
  };

  const cleaned = cleanupDrafts(parseStoredDrafts());
  const sameScopeDrafts = cleaned
    .filter((draft) => isSameScope(draft, input))
    .slice(0, CHAPTER_DRAFT_LIMIT - 1);
  const otherDrafts = cleaned.filter((draft) => !isSameScope(draft, input));
  const nextDrafts = [nextDraft, ...sameScopeDrafts, ...otherDrafts];

  persistDrafts(nextDrafts);
  return nextDrafts.filter((draft) => isSameScope(draft, input));
};

export const deleteChapterDraft = (scope: DraftScope, draftId: string) => {
  const nextDrafts = cleanupDrafts(parseStoredDrafts()).filter(
    (draft) => !(isSameScope(draft, scope) && draft.id === draftId)
  );
  persistDrafts(nextDrafts);
  return nextDrafts.filter((draft) => isSameScope(draft, scope));
};

export const clearChapterDrafts = (scope: DraftScope) => {
  const nextDrafts = cleanupDrafts(parseStoredDrafts()).filter(
    (draft) => !isSameScope(draft, scope)
  );
  persistDrafts(nextDrafts);
  return [] as ChapterDraft[];
};
