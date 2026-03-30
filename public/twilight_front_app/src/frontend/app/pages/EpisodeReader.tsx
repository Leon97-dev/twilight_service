'use client';

import { Link, useNavigate } from '@/src/frontend/lib/router';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Bookmark,
  Share2,
  MessageSquare,
  Home,
  ThumbsUp,
  Send,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import {
  BACKEND_ORIGIN,
  chapterApi,
  commentApi,
  likeApi,
  type ChapterDetail,
  type ChapterNovel,
  type ReaderComment,
} from '@/src/frontend/lib/api';
import {
  novels,
  episodes,
  comments as mockComments,
  getUserRank,
} from '../data/mockData';

interface EpisodeReaderProps {
  novelId: string;
  episodeNum: string;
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

const formatCommentDateTime = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  const year = String(date.getFullYear()).slice(-2);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');

  return `${year}. ${month}. ${day}. ${hour}시 ${minute}분`;
};

const toAbsoluteAvatarUrl = (value?: string | null) => {
  if (!value) {
    return null;
  }

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  return `${BACKEND_ORIGIN}${value.startsWith('/') ? value : `/${value}`}`;
};

export function EpisodeReader({ novelId, episodeNum }: EpisodeReaderProps) {
  const navigate = useNavigate();
  const parsedNovelId = Number(novelId);
  const currentEpisodeNum = Number(episodeNum);
  const fallbackNovel = novels.find((novel) => novel.id === parsedNovelId);
  const fallbackEpisode = episodes.find(
    (episode) =>
      episode.novelId === parsedNovelId && episode.number === currentEpisodeNum
  );
  const fallbackEpisodes = episodes.filter(
    (episode) => episode.novelId === parsedNovelId
  );

  const [novel, setNovel] = useState<ChapterNovel | null>(null);
  const [chapter, setChapter] = useState<ChapterDetail | null>(null);
  const [navigation, setNavigation] = useState<{
    previousNumber: number | null;
    nextNumber: number | null;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [comments, setComments] = useState<ReaderComment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [brokenAvatarCommentIds, setBrokenAvatarCommentIds] = useState<number[]>([]);
  const [chapterLikeState, setChapterLikeState] = useState({
    liked: false,
    likeCount: 0,
  });
  const sortedComments = [...comments].sort((left, right) => {
    const leftTime = new Date(left.createdAt).getTime();
    const rightTime = new Date(right.createdAt).getTime();

    if (Number.isFinite(leftTime) && Number.isFinite(rightTime) && leftTime !== rightTime) {
      return rightTime - leftTime;
    }

    return right.id - left.id;
  });

  useEffect(() => {
    setBrokenAvatarCommentIds([]);
  }, [comments]);

  const loadComments = async (chapterId?: number) => {
    if (chapterId) {
      try {
        const response = await commentApi.listByChapter(chapterId);
        setComments(response.comments);
        return;
      } catch {
        // fallback below
      }
    }

    setComments(
      mockComments.filter(
        (comment) =>
          comment.novelId === parsedNovelId &&
          comment.episodeNumber === currentEpisodeNum
      )
    );
  };

  useEffect(() => {
    let cancelled = false;

    const loadChapter = async () => {
      setIsLoading(true);

      try {
        const response = await chapterApi.getPublicChapter(
          parsedNovelId,
          currentEpisodeNum
        );
        if (cancelled) {
          return;
        }
        setNovel(response.novel);
        setChapter(response.chapter);
        setNavigation(response.navigation);
        setChapterLikeState({
          liked: false,
          likeCount: response.chapter.likes,
        });
      } catch {
        if (cancelled) {
          return;
        }
        setNovel(null);
        setChapter(null);
        setNavigation(null);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    if (Number.isNaN(parsedNovelId) || Number.isNaN(currentEpisodeNum)) {
      setIsLoading(false);
      return () => {
        cancelled = true;
      };
    }

    loadChapter();

    return () => {
      cancelled = true;
    };
  }, [parsedNovelId, currentEpisodeNum]);

  useEffect(() => {
    let cancelled = false;

    loadComments(chapter?.id).catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [parsedNovelId, currentEpisodeNum, chapter?.id]);

  const displayNovel = novel
    ? {
        id: novel.id,
        title: novel.title,
        author: novel.authorName,
        episodes: novel.episodes,
      }
    : fallbackNovel;

  const displayEpisode = chapter
    ? {
        id: chapter.id,
        number: chapter.number,
        title: chapter.title,
        content: chapter.content,
        publishedAt: formatDate(
          chapter.publishedAt,
          formatDate(chapter.createdAt, '')
        ),
        views: chapter.views,
        likes: chapter.likes,
      }
    : fallbackEpisode;

  const hasPrev = navigation
    ? navigation.previousNumber !== null
    : currentEpisodeNum > 1;
  const hasNext = navigation
    ? navigation.nextNumber !== null
    : currentEpisodeNum < (displayNovel?.episodes || 0);

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <p className="text-muted-foreground text-xl">
          회차를 불러오는 중입니다.
        </p>
      </div>
    );
  }

  if (!displayNovel) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <p className="text-muted-foreground text-xl">
          작품을 찾을 수 없습니다.
        </p>
        <Link
          to="/novels"
          className="text-accent hover:text-primary mt-4 inline-block"
        >
          작품 목록으로 돌아가기
        </Link>
      </div>
    );
  }

  const episodeTitle = displayEpisode?.title || `${currentEpisodeNum}화`;
  const episodeContent =
    displayEpisode?.content ||
    `${displayNovel.title}의 ${currentEpisodeNum}화 내용입니다.\n\n이 부분은 실제 에피소드 내용으로 채워질 예정입니다. 데모 버전에서는 1~2화의 내용만 표시됩니다.`;

  const handleAddComment = () => {
    if (!newComment.trim()) {
      return;
    }

    const submit = async () => {
      if (chapter?.id) {
        try {
          await commentApi.create(chapter.id, newComment);
          await loadComments(chapter.id);
          setNewComment('');
          return;
        } catch (error) {
          alert(
            error instanceof Error ? error.message : '댓글 등록에 실패했습니다.'
          );
          return;
        }
      }

      const userRank = getUserRank(24);
      const newCommentObj = {
        id: comments.length + 1,
        episodeId: displayEpisode?.id || 0,
        novelId: parsedNovelId,
        episodeNumber: currentEpisodeNum,
        userId: 999,
        userName: '익명의 사용자',
        userRank,
        content: newComment,
        createdAt: new Date().toLocaleString('ko-KR'),
        likes: 0,
      };
      setComments([...comments, newCommentObj]);
      setNewComment('');
    };

    void submit();
  };

  const handleToggleCommentLike = async (commentId: number) => {
    try {
      await likeApi.toggleComment(commentId);
      await loadComments(chapter?.id);
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : '댓글 좋아요 처리에 실패했습니다.'
      );
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    try {
      await commentApi.remove(commentId);
      await loadComments(chapter?.id);
    } catch (error) {
      alert(
        error instanceof Error ? error.message : '댓글 삭제에 실패했습니다.'
      );
    }
  };

  const handleReportComment = async (commentId: number) => {
    const reason = window.prompt('신고 사유를 입력해 주세요.');
    if (!reason?.trim()) {
      return;
    }

    try {
      const response = await commentApi.report(commentId, reason.trim());
      alert(response.message);
    } catch (error) {
      alert(
        error instanceof Error ? error.message : '댓글 신고에 실패했습니다.'
      );
    }
  };

  const handlePurchaseChapter = async () => {
    if (!chapter?.id) {
      return;
    }

    try {
      setIsPurchasing(true);
      await chapterApi.purchase(chapter.id);
      const response = await chapterApi.getPublicChapter(
        parsedNovelId,
        currentEpisodeNum
      );
      setNovel(response.novel);
      setChapter(response.chapter);
      setNavigation(response.navigation);
    } catch (error) {
      alert(
        error instanceof Error ? error.message : '회차 구매에 실패했습니다.'
      );
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleToggleChapterLike = async () => {
    if (!chapter?.id) {
      return;
    }

    try {
      const response = await likeApi.toggleChapter(chapter.id);
      setChapterLikeState({
        liked: response.liked,
        likeCount: response.likeCount,
      });
    } catch (error) {
      alert(
        error instanceof Error ? error.message : '좋아요 처리에 실패했습니다.'
      );
    }
  };

  const episodeOptions = chapter
    ? Array.from({ length: displayNovel.episodes }, (_, index) => index + 1)
    : fallbackEpisodes.map((episode) => episode.number);

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-16 z-40 bg-card border-b border-border">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <Link
              to={`/novel/${novelId}`}
              className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <Home className="w-5 h-5" />
              <span className="hidden sm:inline">작품 홈으로</span>
            </Link>
            <div className="flex items-center gap-2">
              <button
                onClick={handleToggleChapterLike}
                className="p-2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <Heart className="w-5 h-5" />
              </button>
              <button className="p-2 text-muted-foreground hover:text-foreground transition-colors">
                <Bookmark className="w-5 h-5" />
              </button>
              <button className="p-2 text-muted-foreground hover:text-foreground transition-colors">
                <Share2 className="w-5 h-5" />
              </button>
            </div>
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">
              {displayNovel.title}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {episodeTitle} · {displayNovel.author}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-card border-b border-border">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() =>
                hasPrev &&
                navigate(
                  `/episode/${novelId}/${navigation?.previousNumber ?? currentEpisodeNum - 1}`
                )
              }
              disabled={!hasPrev}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                hasPrev
                  ? 'bg-muted hover:bg-muted/80 text-foreground'
                  : 'bg-muted/50 text-muted-foreground cursor-not-allowed'
              }`}
            >
              <ChevronLeft className="w-5 h-5" />
              <span className="hidden sm:inline">이전 화</span>
            </button>

            <select
              value={currentEpisodeNum}
              onChange={(event) =>
                navigate(`/episode/${novelId}/${event.target.value}`)
              }
              className="px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:border-primary"
            >
              {episodeOptions.map((num) => (
                <option key={num} value={num}>
                  {num}화
                </option>
              ))}
            </select>

            <button
              onClick={() =>
                hasNext &&
                navigate(
                  `/episode/${novelId}/${navigation?.nextNumber ?? currentEpisodeNum + 1}`
                )
              }
              disabled={!hasNext}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                hasNext
                  ? 'bg-muted hover:bg-muted/80 text-foreground'
                  : 'bg-muted/50 text-muted-foreground cursor-not-allowed'
              }`}
            >
              <span className="hidden sm:inline">다음 화</span>
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-12">
        <article className="bg-card border border-border rounded-2xl p-8 md:p-12 shadow-lg">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-foreground mb-4">
              {episodeTitle}
            </h2>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span>
                {displayEpisode?.publishedAt ||
                  new Date(2026, 1, 19 + currentEpisodeNum).toLocaleDateString(
                    'ko-KR'
                  )}
              </span>
              <span>·</span>
              <span>
                조회{' '}
                {displayEpisode?.views.toLocaleString() ||
                  Math.floor(Math.random() * 50000 + 10000).toLocaleString()}
              </span>
            </div>
          </div>

          <div className="prose max-w-none">
            {chapter?.locked ? (
              <div className="rounded-2xl border border-border bg-muted/50 p-8 text-center not-prose">
                <h3 className="text-2xl font-bold text-foreground mb-3">
                  유료 회차입니다
                </h3>
                <p className="text-muted-foreground mb-6">
                  이 회차는 {chapter.price.toLocaleString()} 머니로 구매 후 읽을
                  수 있습니다.
                </p>
                <button
                  onClick={handlePurchaseChapter}
                  disabled={isPurchasing}
                  className="px-6 py-3 bg-primary hover:bg-primary/90 disabled:opacity-60 text-primary-foreground rounded-lg transition-colors shadow-lg shadow-primary/30"
                >
                  {isPurchasing
                    ? '구매 중...'
                    : `${chapter.price.toLocaleString()} 머니로 구매`}
                </button>
              </div>
            ) : (
              <div className="text-foreground leading-relaxed whitespace-pre-line text-lg">
                {episodeContent}
              </div>
            )}
          </div>

          <div className="mt-12 pt-8 border-t border-border">
            <div className="flex items-center justify-center gap-4">
              <button
                onClick={handleToggleChapterLike}
                className="flex items-center gap-2 px-6 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg transition-colors shadow-lg shadow-primary/30"
              >
                <Heart className="w-5 h-5" />
                좋아요{' '}
                {(chapter?.id
                  ? chapterLikeState.likeCount
                  : displayEpisode?.likes
                )?.toLocaleString() ||
                  Math.floor(Math.random() * 2000 + 500).toLocaleString()}
              </button>
              <button className="flex items-center gap-2 px-6 py-3 bg-muted hover:bg-muted/80 text-foreground rounded-lg transition-colors">
                <MessageSquare className="w-5 h-5" />
                댓글
              </button>
            </div>
          </div>
        </article>

        <div className="mt-6 bg-card border border-border rounded-xl p-6 shadow">
          <h3 className="text-foreground font-semibold mb-2">작가의 말</h3>
          <p className="text-muted-foreground text-sm">
            이번 화 재미있게 읽으셨나요? 다음 화도 기대해주세요! 좋아요와 댓글은
            큰 힘이 됩니다. 😊
          </p>
        </div>

        <div className="mt-6 bg-card border border-border rounded-xl p-6 shadow">
          <h3 className="text-foreground font-semibold mb-4 flex items-center gap-2">
            <MessageSquare className="w-5 h-5" />
            댓글 {comments.length}개
          </h3>

          <div className="mb-6">
            <div className="flex gap-2">
              <input
                type="text"
                value={newComment}
                onChange={(event) => setNewComment(event.target.value)}
                onKeyDown={(event) =>
                  event.key === 'Enter' && handleAddComment()
                }
                placeholder="댓글을 입력하세요..."
                className="flex-1 px-4 py-2 bg-input border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary"
              />
              <button
                onClick={() => handleAddComment()}
                className="px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg transition-colors"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-card">
            {sortedComments.length > 0 ? (
              sortedComments.map((comment) => {
                const commentUserRank =
                  comment.userRank ||
                  getUserRank(Math.floor(Math.random() * 30));
                const avatarUrl = toAbsoluteAvatarUrl(comment.userAvatar);
                const shouldShowAvatarImage =
                  Boolean(avatarUrl) && !brokenAvatarCommentIds.includes(comment.id);
                return (
                  <div
                    key={comment.id}
                    className="grid gap-4 border-b border-dashed border-border/80 px-5 py-5 last:border-b-0 md:grid-cols-[220px_minmax(0,1fr)_220px]"
                  >
                    <div className="flex items-start gap-3">
                      <div className="pt-0.5">
                        {shouldShowAvatarImage ? (
                          <img
                            src={avatarUrl ?? undefined}
                            alt={comment.userName}
                            className="w-8 h-8 rounded-full"
                            onError={() =>
                              setBrokenAvatarCommentIds((current) =>
                                current.includes(comment.id)
                                  ? current
                                  : [...current, comment.id]
                              )
                            }
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                            <span className="text-muted-foreground text-xs">
                              {comment.userName[0]}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-lg font-semibold text-foreground">
                            {comment.userName}
                          </span>
                          <span
                            className="text-base"
                            title={commentUserRank.title}
                            style={{
                              filter:
                                'drop-shadow(0 1px 2px rgba(0,0,0,0.3))',
                            }}
                          >
                            {commentUserRank.icon}
                          </span>
                        </div>
                        <div className="mt-1 space-y-0.5 text-sm text-muted-foreground">
                          <p>{formatCommentDateTime(comment.createdAt)}</p>
                          <p>No. {comment.id}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start md:pr-6">
                      <p className="text-xl font-medium leading-9 text-foreground">
                        {comment.isDeleted
                          ? '삭제된 댓글입니다.'
                          : comment.content}
                      </p>
                    </div>

                    <div className="flex flex-col items-start justify-between gap-4 text-sm text-muted-foreground md:items-end">
                      <div className="flex items-center gap-3">
                        {!comment.isDeleted && !comment.canDelete && (
                          <button
                            onClick={() => handleReportComment(comment.id)}
                            className="font-semibold hover:text-foreground transition-colors"
                          >
                            신고
                          </button>
                        )}
                        <button
                          onClick={() => handleToggleCommentLike(comment.id)}
                          className="flex items-center gap-1.5 font-semibold hover:text-primary transition-colors"
                        >
                          <ThumbsUp className="w-4 h-4" />
                          <span className="text-foreground">찬성:</span>
                          <span className="text-primary">{comment.likes}</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-3 text-xs">
                        {comment.canDelete && !comment.isDeleted && (
                          <button
                            onClick={() => handleDeleteComment(comment.id)}
                            className="hover:text-red-500 transition-colors"
                          >
                            삭제
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-8 text-center text-muted-foreground">
                아직 댓글이 없습니다. 첫 댓글을 남겨보세요!
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="sticky bottom-0 bg-card border-t border-border py-4 shadow-lg">
        <div className="max-w-4xl mx-auto px-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() =>
                hasPrev &&
                navigate(
                  `/episode/${novelId}/${navigation?.previousNumber ?? currentEpisodeNum - 1}`
                )
              }
              disabled={!hasPrev}
              className={`flex items-center gap-2 px-6 py-3 rounded-lg transition-colors ${
                hasPrev
                  ? 'bg-muted hover:bg-muted/80 text-foreground'
                  : 'bg-muted/50 text-muted-foreground cursor-not-allowed'
              }`}
            >
              <ChevronLeft className="w-5 h-5" />
              이전 화
            </button>

            <Link
              to={`/novel/${novelId}`}
              className="px-6 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg transition-colors shadow-lg shadow-primary/30"
            >
              목록
            </Link>

            <button
              onClick={() =>
                hasNext &&
                navigate(
                  `/episode/${novelId}/${navigation?.nextNumber ?? currentEpisodeNum + 1}`
                )
              }
              disabled={!hasNext}
              className={`flex items-center gap-2 px-6 py-3 rounded-lg transition-colors ${
                hasNext
                  ? 'bg-muted hover:bg-muted/80 text-foreground'
                  : 'bg-muted/50 text-muted-foreground cursor-not-allowed'
              }`}
            >
              다음 화
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
