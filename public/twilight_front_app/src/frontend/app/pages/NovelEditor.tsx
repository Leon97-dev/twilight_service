'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from '@/src/frontend/lib/router';
import {
  BookOpen,
  ImageIcon,
  Tag,
  Calendar,
  Save,
  Upload,
  Sparkles,
} from 'lucide-react';
import {
  novelManageApi,
  uploadApi,
  type NovelWritePayload,
} from '@/src/frontend/lib/api';
import { getNovelCoverSrc } from '@/src/frontend/lib/cover';
import { genres } from '../data/mockData';

interface NovelEditorProps {
  mode: 'create' | 'edit';
  novelId?: string;
}

const weekDays = ['월', '화', '수', '목', '금', '토', '일'];
const COVER_MAX_FILE_SIZE = 2 * 1024 * 1024;
const COVER_ALLOWED_TYPES = ['image/jpeg', 'image/png'];
const COVER_WIDTH = 400;
const COVER_HEIGHT = 572;

const normalizePayload = (payload: NovelWritePayload): NovelWritePayload => ({
  title: payload.title.trim(),
  genre: payload.genre.trim(),
  description: payload.description.trim(),
  coverImageUrl: payload.coverImageUrl?.trim() ?? '',
  tags: (payload.tags ?? []).filter(Boolean),
  serialScheduleType: payload.serialScheduleType ?? 'FREE',
  serialScheduleDays:
    payload.serialScheduleType === 'WEEKLY' ? payload.serialScheduleDays ?? [] : [],
  status: payload.status ?? 'DRAFT',
  visibility: payload.visibility ?? 'PUBLIC',
  ageRating: payload.ageRating ?? 0,
});

const areStringArraysEqual = (left: string[] = [], right: string[] = []) =>
  left.length === right.length &&
  left.every((item, index) => item === right[index]);

const loadImageMeta = (file: File) =>
  new Promise<{ width: number; height: number }>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new window.Image();

    image.onload = () => {
      resolve({ width: image.width, height: image.height });
      URL.revokeObjectURL(objectUrl);
    };

    image.onerror = () => {
      reject(new Error('이미지 정보를 읽지 못했습니다.'));
      URL.revokeObjectURL(objectUrl);
    };

    image.src = objectUrl;
  });

const validateCoverFile = async (file: File) => {
  if (!COVER_ALLOWED_TYPES.includes(file.type)) {
    return '표지는 JPG, PNG 파일만 등록할 수 있습니다.';
  }

  if (file.size > COVER_MAX_FILE_SIZE) {
    return '표지는 2MB 이하 파일만 등록할 수 있습니다.';
  }

  const { width, height } = await loadImageMeta(file);
  if (width !== COVER_WIDTH || height !== COVER_HEIGHT) {
    return `표지 크기는 ${COVER_WIDTH} x ${COVER_HEIGHT}px만 허용됩니다.`;
  }

  return null;
};

export function NovelEditor({ mode, novelId }: NovelEditorProps) {
  const navigate = useNavigate();
  const parsedNovelId = novelId ? Number(novelId) : null;
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const [isLoading, setIsLoading] = useState(mode === 'edit');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [coverError, setCoverError] = useState('');
  const [newTag, setNewTag] = useState('');
  const [initialFormData, setInitialFormData] = useState<NovelWritePayload | null>(null);
  const [formData, setFormData] = useState<NovelWritePayload>({
    title: '',
    genre: '',
    description: '',
    coverImageUrl: '',
    tags: [],
    serialScheduleType: 'FREE',
    serialScheduleDays: [],
    status: 'DRAFT',
    visibility: 'PUBLIC',
    ageRating: 0,
  });

  const coverPreviewSrc = useMemo(
    () => getNovelCoverSrc(formData.title, formData.coverImageUrl),
    [formData.coverImageUrl, formData.title]
  );
  const genreOptions = useMemo(
    () =>
      Array.from(new Set([...genres, formData.genre].filter(Boolean))),
    [formData.genre]
  );

  useEffect(() => {
    if (mode !== 'edit' || !parsedNovelId) {
      return;
    }

    let cancelled = false;

    const loadNovel = async () => {
      try {
        const response = await novelManageApi.getMine(parsedNovelId);
        if (cancelled) {
          return;
        }

        const novel = response.novel;
        const nextFormData: NovelWritePayload = {
          title: novel.title,
          genre: novel.genre,
          description: novel.description ?? '',
          coverImageUrl: novel.coverImageUrl ?? '',
          tags: novel.tags,
          serialScheduleType:
            novel.serialSchedule.type.toUpperCase() as NovelWritePayload['serialScheduleType'],
          serialScheduleDays: novel.serialSchedule.days,
          status: novel.status as NovelWritePayload['status'],
          visibility: novel.visibility as NovelWritePayload['visibility'],
          ageRating: novel.ageRating,
        };

        setFormData(nextFormData);
        setInitialFormData(nextFormData);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : '작품 정보를 불러오지 못했습니다.';
        alert(message);
        navigate('/my-novels');
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    loadNovel();

    return () => {
      cancelled = true;
    };
  }, [mode, parsedNovelId, navigate]);

  const handleAddTag = () => {
    if (newTag.trim() && (formData.tags?.length ?? 0) < 5) {
      setFormData((current) => ({
        ...current,
        tags: [...(current.tags ?? []), newTag.trim()],
      }));
      setNewTag('');
    }
  };

  const handleRemoveTag = (index: number) => {
    setFormData((current) => ({
      ...current,
      tags: (current.tags ?? []).filter((_, tagIndex) => tagIndex !== index),
    }));
  };

  const toggleWeekDay = (day: string) => {
    setFormData((current) => {
      const days = current.serialScheduleDays ?? [];
      return {
        ...current,
        serialScheduleDays: days.includes(day)
          ? days.filter((item) => item !== day)
          : [...days, day],
      };
    });
  };

  const uploadCoverFile = async (file: File) => {
    const validationMessage = await validateCoverFile(file);
    if (validationMessage) {
      setCoverError(validationMessage);
      return;
    }

    setCoverError('');
    setIsUploadingCover(true);

    try {
      const response = await uploadApi.uploadImage(file);
      setFormData((current) => ({
        ...current,
        coverImageUrl: response.imageUrl,
      }));
    } catch (error) {
      setCoverError(
        error instanceof Error ? error.message : '표지 업로드에 실패했습니다.'
      );
    } finally {
      setIsUploadingCover(false);
    }
  };

  const handleCoverInputChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    await uploadCoverFile(file);
    event.target.value = '';
  };

  const resetToDefaultCover = () => {
    setCoverError('');
    setFormData((current) => ({
      ...current,
      coverImageUrl: '',
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      const response =
        mode === 'create'
          ? await novelManageApi.create({
              ...normalizePayload(formData),
              coverImageUrl: normalizePayload(formData).coverImageUrl || undefined,
            })
          : await (() => {
              const normalizedCurrent = normalizePayload(formData);
              const normalizedInitial = normalizePayload(
                initialFormData ?? formData
              );
              const payload: Partial<NovelWritePayload> = {};

              if (normalizedCurrent.title !== normalizedInitial.title) {
                payload.title = normalizedCurrent.title;
              }
              if (normalizedCurrent.genre !== normalizedInitial.genre) {
                payload.genre = normalizedCurrent.genre;
              }
              if (normalizedCurrent.description !== normalizedInitial.description) {
                payload.description = normalizedCurrent.description;
              }
              if (
                (normalizedCurrent.coverImageUrl ?? '') !==
                (normalizedInitial.coverImageUrl ?? '')
              ) {
                payload.coverImageUrl = normalizedCurrent.coverImageUrl;
              }
              if (
                !areStringArraysEqual(
                  normalizedCurrent.tags ?? [],
                  normalizedInitial.tags ?? []
                )
              ) {
                payload.tags = normalizedCurrent.tags;
              }
              if (
                normalizedCurrent.serialScheduleType !==
                normalizedInitial.serialScheduleType
              ) {
                payload.serialScheduleType = normalizedCurrent.serialScheduleType;
              }
              if (
                !areStringArraysEqual(
                  normalizedCurrent.serialScheduleDays ?? [],
                  normalizedInitial.serialScheduleDays ?? []
                )
              ) {
                payload.serialScheduleDays = normalizedCurrent.serialScheduleDays;
              }
              if (normalizedCurrent.status !== normalizedInitial.status) {
                payload.status = normalizedCurrent.status;
              }
              if (normalizedCurrent.visibility !== normalizedInitial.visibility) {
                payload.visibility = normalizedCurrent.visibility;
              }
              if (normalizedCurrent.ageRating !== normalizedInitial.ageRating) {
                payload.ageRating = normalizedCurrent.ageRating;
              }

              if (Object.keys(payload).length === 0) {
                throw new Error('변경된 내용이 없습니다.');
              }

              return novelManageApi.update(parsedNovelId!, payload);
            })();

      alert(mode === 'create' ? '작품이 등록되었습니다.' : '작품이 수정되었습니다.');
      navigate(`/my-novels/${response.novel.id}/chapters`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : '작품 저장에 실패했습니다.';
      alert(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-muted-foreground">
        작품 정보를 불러오는 중입니다.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-8">
        <div className="mb-2 flex items-center gap-3">
          <BookOpen className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold text-foreground">
            {mode === 'create' ? '새 작품 등록' : '작품 수정'}
          </h1>
        </div>
        <p className="text-muted-foreground">
          {mode === 'create'
            ? '새로운 웹소설을 작성하고 독자들과 공유하세요'
            : '작품 정보와 연재 설정을 수정하세요'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-lg">
          <h2 className="mb-6 text-xl font-bold text-foreground">기본 정보</h2>

          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">
                작품 제목 *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(event) =>
                  setFormData((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                className="w-full rounded-lg border border-border bg-input px-4 py-3 text-foreground placeholder-muted-foreground focus:border-primary focus:outline-none"
                placeholder="작품 제목을 입력하세요"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">
                장르 *
              </label>
              <select
                value={formData.genre}
                onChange={(event) =>
                  setFormData((current) => ({
                    ...current,
                    genre: event.target.value,
                  }))
                }
                className="w-full rounded-lg border border-border bg-input px-4 py-3 text-foreground focus:border-primary focus:outline-none"
                required
              >
                <option value="">장르를 선택하세요</option>
                {genreOptions.map((genre) => (
                  <option key={genre} value={genre}>
                    {genre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">
                작품 소개 *
              </label>
              <textarea
                value={formData.description}
                onChange={(event) =>
                  setFormData((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                rows={5}
                className="w-full resize-none rounded-lg border border-border bg-input px-4 py-3 text-foreground placeholder-muted-foreground focus:border-primary focus:outline-none"
                placeholder="작품의 줄거리나 특징을 소개해주세요"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">
                작품 표지
              </label>
              <div className="rounded-2xl border border-border bg-muted/30 p-5">
                <div className="flex flex-col gap-5 md:flex-row">
                  <div className="w-full md:w-[210px]">
                    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                      <img
                        src={coverPreviewSrc}
                        alt={formData.title || '기본 표지'}
                        className="h-[300px] w-full object-cover"
                      />
                    </div>
                  </div>
                  <div className="flex-1 space-y-4">
                    <div>
                      <p className="text-sm font-semibold text-foreground">표지 등록</p>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">
                        표지는 URL이 아니라 업로드 방식으로 등록됩니다. 등록하지 않으면
                        Twilight 스타일 기본 표지에 작품 제목이 자동으로 들어갑니다.
                      </p>
                    </div>

                    <div className="grid gap-3 text-sm text-muted-foreground md:grid-cols-3">
                      <div className="rounded-xl border border-border bg-card px-4 py-3">
                        용량 2MB 이하
                      </div>
                      <div className="rounded-xl border border-border bg-card px-4 py-3">
                        JPG, PNG 지원
                      </div>
                      <div className="rounded-xl border border-border bg-card px-4 py-3">
                        400 x 572 px
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <input
                        ref={coverInputRef}
                        type="file"
                        accept="image/jpeg,image/png"
                        className="hidden"
                        onChange={handleCoverInputChange}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setCoverError('');
                          coverInputRef.current?.click();
                        }}
                        disabled={isUploadingCover}
                        className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
                      >
                        <Upload className="h-4 w-4" />
                        {isUploadingCover ? '업로드 중...' : '표지 등록'}
                      </button>
                      {formData.coverImageUrl ? (
                        <button
                          type="button"
                          onClick={resetToDefaultCover}
                          className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-3 font-medium text-foreground transition-colors hover:bg-muted"
                        >
                          <Sparkles className="h-4 w-4 text-primary" />
                          기본 표지 사용
                        </button>
                      ) : null}
                    </div>

                    <p className="text-xs leading-5 text-muted-foreground">
                      표지를 따로 등록하지 않아도 작품 제목이 들어간 기본 표지가
                      적용되므로 바로 등록할 수 있습니다.
                    </p>
                    {coverError ? (
                      <p className="text-sm font-medium text-destructive">{coverError}</p>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-lg">
          <h2 className="mb-6 flex items-center gap-2 text-xl font-bold text-foreground">
            <Tag className="h-5 w-5" />
            태그
          </h2>

          <div className="space-y-4">
            <div className="flex gap-2">
              <input
                type="text"
                value={newTag}
                onChange={(event) => setNewTag(event.target.value)}
                onKeyDown={(event) => {
                  if (event.nativeEvent.isComposing || event.keyCode === 229) {
                    return;
                  }
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    handleAddTag();
                  }
                }}
                className="flex-1 rounded-lg border border-border bg-input px-4 py-3 text-foreground placeholder-muted-foreground focus:border-primary focus:outline-none"
                placeholder="태그를 입력하고 Enter (최대 5개)"
                maxLength={20}
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="rounded-lg bg-muted px-6 py-3 text-foreground transition-colors hover:bg-muted/80"
              >
                추가
              </button>
            </div>

            {(formData.tags ?? []).length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {(formData.tags ?? []).map((tag, index) => (
                  <span
                    key={`${tag}-${index}`}
                    className="flex items-center gap-2 rounded-full border border-primary/30 bg-primary/20 px-3 py-1.5 text-sm text-primary"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(index)}
                      className="hover:text-primary/70"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-lg">
          <h2 className="mb-6 flex items-center gap-2 text-xl font-bold text-foreground">
            <Calendar className="h-5 w-5" />
            연재 일정
          </h2>

          <div className="space-y-4">
            <div className="flex gap-3">
              {[
                ['DAILY', '매일 연재'],
                ['WEEKLY', '요일별 연재'],
                ['FREE', '자유 연재'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() =>
                    setFormData((current) => ({
                      ...current,
                      serialScheduleType: value as NovelWritePayload['serialScheduleType'],
                    }))
                  }
                  className={`flex-1 rounded-lg px-4 py-3 transition-colors ${
                    formData.serialScheduleType === value
                      ? 'bg-primary text-primary-foreground shadow-md'
                      : 'bg-muted text-foreground hover:bg-muted/80'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {formData.serialScheduleType === 'WEEKLY' ? (
              <div>
                <p className="mb-3 text-sm text-muted-foreground">
                  연재 요일을 선택하세요:
                </p>
                <div className="flex flex-wrap gap-2">
                  {weekDays.map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleWeekDay(day)}
                      className={`rounded-lg px-4 py-2 transition-colors ${
                        (formData.serialScheduleDays ?? []).includes(day)
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-foreground hover:bg-muted/80'
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-lg">
          <h2 className="mb-6 text-xl font-bold text-foreground">공개 설정</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <select
              value={formData.status}
              onChange={(event) =>
                setFormData((current) => ({
                  ...current,
                  status: event.target.value as NovelWritePayload['status'],
                }))
              }
              className="rounded-lg border border-border bg-input px-4 py-3 text-foreground focus:border-primary focus:outline-none"
            >
              <option value="DRAFT">초안</option>
              <option value="ONGOING">연재 중</option>
              <option value="HIATUS">휴재</option>
              <option value="COMPLETED">완결</option>
              <option value="HIDDEN">숨김</option>
            </select>
            <select
              value={formData.visibility}
              onChange={(event) =>
                setFormData((current) => ({
                  ...current,
                  visibility: event.target.value as NovelWritePayload['visibility'],
                }))
              }
              className="rounded-lg border border-border bg-input px-4 py-3 text-foreground focus:border-primary focus:outline-none"
            >
              <option value="PUBLIC">공개</option>
              <option value="UNLISTED">링크 공개</option>
              <option value="PRIVATE">비공개</option>
            </select>
            <select
              value={formData.ageRating}
              onChange={(event) =>
                setFormData((current) => ({
                  ...current,
                  ageRating: Number(event.target.value),
                }))
              }
              className="rounded-lg border border-border bg-input px-4 py-3 text-foreground focus:border-primary focus:outline-none"
            >
              <option value={0}>전체 이용가</option>
              <option value={15}>15세 이용가</option>
              <option value={19}>19세 이용가</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/my-novels')}
            className="rounded-lg bg-muted px-6 py-3 text-foreground transition-colors hover:bg-muted/80"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition-colors hover:bg-primary/90 disabled:opacity-60"
          >
            <Save className="h-5 w-5" />
            {isSubmitting ? '저장 중...' : mode === 'create' ? '작품 등록' : '작품 수정'}
          </button>
        </div>
      </form>
    </div>
  );
}
