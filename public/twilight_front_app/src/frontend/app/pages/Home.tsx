'use client';

import { useEffect, useState } from 'react';
import { Link, useNavigate } from '@/src/frontend/lib/router';
import { TrendingUp, Star, Clock, BookOpen, Bell, UserRound, Coins, ArrowRight } from 'lucide-react';
import { publicNovelApi, userApi, type PublicNovel, type ProfileUser } from '@/src/frontend/lib/api';
import { NovelCard } from '../components/NovelCard';

type HomeNotification =
  Awaited<ReturnType<typeof userApi.listNotifications>>['notifications'][number];

export function Home() {
  const navigate = useNavigate();
  const [popularNovels, setPopularNovels] = useState<PublicNovel[]>([]);
  const [recentNovels, setRecentNovels] = useState<PublicNovel[]>([]);
  const [rankingNovels, setRankingNovels] = useState<PublicNovel[]>([]);
  const [me, setMe] = useState<ProfileUser | null>(null);
  const [notifications, setNotifications] = useState<HomeNotification[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadHome = async () => {
      try {
        const [homeResponse, meResponse, notificationResponse] = await Promise.all([
          publicNovelApi.home(),
          userApi.getMe().catch(() => null),
          userApi.listNotifications().catch(() => null),
        ]);
        if (cancelled) {
          return;
        }
        setLoadError(null);
        setPopularNovels(homeResponse.sections.popular);
        setRecentNovels(homeResponse.sections.recent);
        setRankingNovels(homeResponse.sections.ranking);
        setMe(meResponse?.user ?? null);
        setNotifications(notificationResponse?.notifications ?? []);
      } catch {
        if (cancelled) {
          return;
        }
        setLoadError('공개 작품 목록을 불러오지 못했습니다.');
        setPopularNovels([]);
        setRecentNovels([]);
        setRankingNovels([]);
        setMe(null);
        setNotifications([]);
      }
    };

    loadHome();

    return () => {
      cancelled = true;
    };
  }, []);

  const renderNovelGrid = (items: PublicNovel[], emptyMessage: string) => {
    if (items.length === 0) {
      return (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center text-muted-foreground">
          {emptyMessage}
        </div>
      );
    }

    return (
      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
        {items.map((novel) => (
          <NovelCard key={novel.id} novel={novel} />
        ))}
      </div>
    );
  };

  const unreadNotifications = notifications.filter((notification) => !notification.isRead);

  const handleNotificationClick = async (notification: HomeNotification) => {
    try {
      if (!notification.isRead) {
        await userApi.readNotification(notification.id);
        setNotifications((current) =>
          current.map((item) =>
            item.id === notification.id
              ? { ...item, isRead: true, readAt: new Date().toISOString() }
              : item
          )
        );
      }
    } catch {
      // navigate anyway
    }

    if (notification.link) {
      navigate(notification.link);
    }
  };

  const handleReadAllNotifications = async () => {
    try {
      await userApi.readAllNotifications();
      setNotifications((current) =>
        current.map((item) => ({
          ...item,
          isRead: true,
          readAt: item.readAt ?? new Date().toISOString(),
        }))
      );
    } catch {
      // ignore for now
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <section className="mb-12">
        <div className="relative h-[400px] rounded-2xl overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1516979187457-637abb4f9353?w=1200&h=400&fit=crop"
            alt="Hero"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-transparent flex items-center">
            <div className="px-12">
              <h1 className="text-5xl font-bold text-white mb-4">
                무한한 이야기의 세계
              </h1>
              <p className="text-xl text-gray-300 mb-6">
                매일 업데이트되는 최신 웹소설을 만나보세요
              </p>
              <Link
                to="/novels"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#7D53DE] hover:bg-[#6B46CC] text-white font-semibold rounded-lg transition-colors shadow-lg shadow-[#7D53DE]/30"
              >
                <BookOpen className="w-5 h-5" />
                모든 작품 보기
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mb-12">
        <div className="grid gap-6 xl:grid-cols-[1.25fr_0.95fr]">
          <div className="relative overflow-hidden rounded-[30px] border border-[#d9def1] bg-[linear-gradient(135deg,#191f4d_0%,#3745a3_42%,#60d2ff_100%)] p-8 text-white shadow-[0_24px_80px_rgba(53,67,153,0.28)]">
            <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute bottom-0 right-0 h-40 w-40 rounded-full bg-black/10 blur-2xl" />
            <div className="relative max-w-xl">
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-cyan-100/85">
                Twilight Spotlight
              </p>
              <h2 className="mt-4 text-3xl font-bold leading-tight md:text-4xl">
                본인 인증하고 무료 머니 받고,
                <br />
                좋아하는 작품 새 화 알림도 바로 받으세요
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-7 text-blue-50/88 md:text-base">
                관심 작품을 놓치지 않도록 새 화 공개 알림을 준비했습니다. 작품을 좋아요하거나 북마크하면 내 패널에서 바로 확인할 수 있습니다.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/novels"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#243169] transition-colors hover:bg-blue-50"
                >
                  작품 둘러보기
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/15"
                >
                  내 설정 보기
                </Link>
              </div>
            </div>
          </div>

          <div className="rounded-[30px] border border-border bg-card p-6 shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
            {me ? (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
                      {me.profileImageUrl ? (
                        <img
                          src={me.profileImageUrl}
                          alt={me.nickName ?? me.name}
                          className="h-full w-full rounded-full object-cover"
                        />
                      ) : (
                        <UserRound className="h-8 w-8" />
                      )}
                    </div>
                    <div>
                      <div className="text-xl font-bold text-foreground">
                        {me.nickName ?? me.name}
                      </div>
                      <div className="mt-1 text-sm text-muted-foreground">
                        {me.rank?.icon ?? '🌱'} {me.rank?.title ?? '새싹 독자'}
                      </div>
                    </div>
                  </div>
                  <Link
                    to="/profile"
                    className="rounded-xl border border-border px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                  >
                    내 정보
                  </Link>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-border bg-muted/30 px-4 py-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                      <Bell className="h-4 w-4 text-primary" />
                      읽지 않은 알림
                    </div>
                    <div className="mt-2 text-2xl font-bold text-foreground">
                      {unreadNotifications.length}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-border bg-muted/30 px-4 py-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                      <Coins className="h-4 w-4 text-primary" />
                      보유 머니
                    </div>
                    <div className="mt-2 text-2xl font-bold text-foreground">
                      {(me.money?.total ?? 0).toLocaleString('ko-KR')}
                    </div>
                  </div>
                </div>

                <div className="mt-6">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <h3 className="text-base font-semibold text-foreground">최근 알림</h3>
                    {notifications.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          void handleReadAllNotifications();
                        }}
                        className="text-xs font-semibold text-primary transition-colors hover:text-primary/80"
                      >
                        전체 읽음
                      </button>
                    ) : null}
                  </div>

                  {notifications.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                      아직 도착한 알림이 없습니다.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {notifications.slice(0, 4).map((notification) => (
                        <button
                          key={notification.id}
                          type="button"
                          onClick={() => {
                            void handleNotificationClick(notification);
                          }}
                          className={`w-full rounded-2xl border px-4 py-4 text-left transition-colors ${
                            notification.isRead
                              ? 'border-border bg-background hover:bg-muted/40'
                              : 'border-primary/25 bg-primary/5 hover:bg-primary/10'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-foreground">
                                {notification.title}
                              </div>
                              <div className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                                {notification.message}
                              </div>
                            </div>
                            {!notification.isRead ? (
                              <span className="mt-1 inline-flex h-2.5 w-2.5 rounded-full bg-primary" />
                            ) : null}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex h-full flex-col justify-between">
                <div>
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Bell className="h-8 w-8" />
                  </div>
                  <h3 className="mt-5 text-2xl font-bold text-foreground">
                    개인 패널
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-muted-foreground">
                    로그인하면 새 화 알림, 보유 머니, 최근 활동을 홈에서 바로 볼 수 있습니다.
                  </p>
                </div>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    로그인
                  </Link>
                  <Link
                    to="/signup"
                    className="inline-flex items-center gap-2 rounded-xl border border-border px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
                  >
                    회원가입
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {loadError ? (
        <div className="mb-10 rounded-2xl border border-[#f1b7c0] bg-[#fff4f6] px-6 py-4 text-sm font-medium text-[#a61b37]">
          {loadError}
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-12">
          <section>
            <div className="flex items-center gap-2 mb-6">
              <TrendingUp className="w-6 h-6 text-accent" />
              <h2 className="text-2xl font-bold text-foreground">인기 작품</h2>
            </div>
            {renderNovelGrid(popularNovels, '공개된 인기 작품이 아직 없습니다.')}
          </section>

          <section>
            <div className="flex items-center gap-2 mb-6">
              <Clock className="w-6 h-6 text-primary" />
              <h2 className="text-2xl font-bold text-foreground">최근 업데이트</h2>
            </div>
            {renderNovelGrid(recentNovels, '최근 업데이트된 공개 작품이 아직 없습니다.')}
          </section>
        </div>

        <div>
          <div className="sticky top-20">
            <div className="flex items-center gap-2 mb-6">
              <Star className="w-6 h-6 text-primary" />
              <h2 className="text-2xl font-bold text-foreground">실시간 랭킹</h2>
            </div>
            <div className="bg-card border border-border rounded-xl p-4 shadow-lg">
              {rankingNovels.length === 0 ? (
                <div className="px-4 py-10 text-center text-sm text-muted-foreground">
                  실시간 랭킹에 표시할 공개 작품이 아직 없습니다.
                </div>
              ) : (
                <div className="space-y-4">
                  {rankingNovels.map((novel, index) => (
                    <Link
                      key={novel.id}
                      to={`/novel/${novel.id}`}
                      className="flex gap-3 hover:bg-muted/50 p-2 rounded-lg transition-colors group"
                    >
                      <div className="flex-shrink-0">
                        <div
                          className={`w-8 h-8 flex items-center justify-center rounded font-bold text-sm ${
                            index === 0
                              ? 'bg-gradient-to-br from-yellow-400 to-orange-500 text-white'
                              : index === 1
                                ? 'bg-gradient-to-br from-gray-300 to-gray-400 text-white'
                                : index === 2
                                  ? 'bg-gradient-to-br from-orange-400 to-orange-600 text-white'
                                  : 'bg-muted text-primary'
                          }`}
                        >
                          {index + 1}
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-foreground font-semibold text-sm line-clamp-1 group-hover:text-primary transition-colors">
                          {novel.title}
                        </h3>
                        <p className="text-xs text-muted-foreground mt-1">{novel.author}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs px-2 py-0.5 bg-primary/20 text-primary rounded border border-primary/30">
                            {novel.genre}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {(novel.likes / 1000).toFixed(1)}K ♥
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
