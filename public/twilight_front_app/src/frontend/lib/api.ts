const configuredApiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
const configuredApiOrigin = process.env.NEXT_PUBLIC_API_ORIGIN?.trim();

const API_BASE_URL =
  configuredApiBaseUrl?.replace(/\/$/, '') ?? 'http://localhost:3113/api';

const getRuntimeHostOrigin = (port: number) => {
  if (typeof window === 'undefined') return null;
  return `${window.location.protocol}//${window.location.hostname}:${port}`;
};

const getBackendOrigin = () => {
  if (configuredApiOrigin && /^https?:\/\//i.test(configuredApiOrigin)) {
    try {
      const parsed = new URL(configuredApiOrigin);
      if (
        (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') &&
        typeof window !== 'undefined' &&
        window.location.hostname !== 'localhost' &&
        window.location.hostname !== '127.0.0.1'
      ) {
        return getRuntimeHostOrigin(3113) ?? configuredApiOrigin.replace(/\/$/, '');
      }
    } catch {
      // ignore invalid NEXT_PUBLIC_API_ORIGIN and fall through
    }

    return configuredApiOrigin.replace(/\/$/, '');
  }

  if (configuredApiBaseUrl) {
    if (/^https?:\/\//i.test(configuredApiBaseUrl)) {
      try {
        const parsed = new URL(configuredApiBaseUrl);
        if (
          (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') &&
          parsed.port === '3000'
        ) {
          return getRuntimeHostOrigin(3113) ?? `${parsed.protocol}//${parsed.hostname}:3113`;
        }
      } catch {
        // fall through to string replacement
      }

      return configuredApiBaseUrl.replace(/\/api\/?$/, '').replace(/\/$/, '');
    }

    if (configuredApiBaseUrl.startsWith('/')) {
      if (
        typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' ||
          window.location.hostname === '127.0.0.1')
      ) {
        return `${window.location.protocol}//${window.location.hostname}:3113`;
      }

      return typeof window !== 'undefined'
        ? window.location.origin
        : 'http://localhost:3113';
    }
  }

  return 'http://localhost:3113';
};

export const BACKEND_ORIGIN = getBackendOrigin();

export const toAbsoluteAssetUrl = (value: string | null | undefined) => {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  const path = value.startsWith('/') ? value : `/${value}`;
  return `${BACKEND_ORIGIN}${path}`;
};

export const buildOAuthStartUrl = (
  provider: 'google' | 'naver' | 'kakao',
  intent: 'login' | 'link',
  redirectTo: string
) => {
  const startUrl = new URL(
    `${BACKEND_ORIGIN}/api/auth/oauth/${provider}/start`
  );
  startUrl.searchParams.set('intent', intent);
  startUrl.searchParams.set('redirectTo', redirectTo);
  return startUrl.toString();
};

type ImageUploadResponse = {
  imageUrl: string;
};

type ApiErrorBody = {
  message?: string;
};

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type RefreshResponse = {
  tokens?: {
    refreshToken: string;
    autoLogin: boolean;
  };
};

type ActionMessageResponse = {
  message: string;
  redirectTo?: string;
};

let refreshPromise: Promise<boolean> | null = null;

const shouldSkipRefresh = (path: string) =>
  path.startsWith('/auth/login') ||
  path.startsWith('/auth/signup') ||
  path.startsWith('/auth/logout') ||
  path.startsWith('/auth/refresh');

async function refreshAccessToken(): Promise<boolean> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });

      if (!response.ok) {
        return false;
      }

      await response.json() as RefreshResponse;

      return true;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function request<T>(
  path: string,
  init?: RequestInit,
  options?: { retryOn401?: boolean }
): Promise<T> {
  const isFormDataBody = init?.body instanceof FormData;

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        ...(!isFormDataBody ? { 'Content-Type': 'application/json' } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError(
      0,
      `백엔드 서버에 연결할 수 없습니다. API 주소: ${API_BASE_URL}`
    );
  }

  if (!response.ok) {
    if (response.status === 401 && options?.retryOn401 !== false && !shouldSkipRefresh(path)) {
      const refreshed = await refreshAccessToken();
      if (refreshed) {
        return request<T>(path, init, { retryOn401: false });
      }
    }

    let message = '요청 처리 중 오류가 발생했습니다.';
    try {
      const body = (await response.json()) as ApiErrorBody;
      if (body?.message) {
        message = body.message;
      }
    } catch {
      // ignore parse error
    }

    throw new ApiError(response.status, message);
  }

  return (await response.json()) as T;
}

async function requestWithFallback<T>(
  paths: string[],
  init?: RequestInit
): Promise<T> {
  let lastError: unknown;

  for (const path of paths) {
    try {
      return await request<T>(path, init);
    } catch (error) {
      lastError = error;
      if (!(error instanceof ApiError) || error.status !== 404) {
        throw error;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new ApiError(404, '요청한 리소스를 찾을 수 없습니다');
}

export type ProfileUser = {
  id: number;
  email: string;
  name: string;
  role?: 'USER' | 'ADMIN' | 'SUPER_ADMIN';
  nickName: string | null;
  bio: string | null;
  profileImageUrl: string | null;
  identityVerifiedAt?: string | null;
  adultVerifiedAt?: string | null;
  isIdentityVerified?: boolean;
  isAdultVerified?: boolean;
  isEmailVerified?: boolean;
  emailVerifiedAt?: string | null;
  referralCode?: string | null;
  referredById?: number | null;
  referralBenefitGranted?: boolean;
  referralStats?: {
    rewardCount: number;
    rewardLimit: number;
    remainingSlots: number;
  };
  socialAccounts?: {
    provider: string;
    providerUserId: string;
    email: string | null;
  }[];
  joinedAt?: string;
  createdAt: string;
  favoriteGenres: string[];
  readCount: number;
  visitCount: number;
  stats?: {
    readCount: number;
    visitCount: number;
    likedNovelCount: number;
    likedChapterCount: number;
  };
  rank?: {
    level: number;
    title: string;
    icon: string;
    color: string;
  };
  money?: {
    total: number;
    charged: number;
    free: number;
  };
  novelUpdateNotificationEnabled?: boolean;
};

export type MoneyCharge = {
  id: number;
  paymentId: string;
  orderName: string;
  amount: number;
  status: 'PENDING' | 'PAID' | 'FAILED' | 'CANCELED';
  paidAt?: string | null;
  failedAt?: string | null;
  canceledAt?: string | null;
  receiptUrl?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ExpiringFreeMoneyGrant = {
  id: number;
  sourceType: 'REFERRAL_REWARD' | 'EVENT_REWARD' | 'GIFT';
  amount: number;
  remainingAmount: number;
  expiresAt: string;
  description: string | null;
  createdAt: string;
};

export type CommentReport = {
  id: number;
  status: 'PENDING' | 'RESOLVED' | 'REJECTED';
  reason: string;
  createdAt: string;
  resolvedAt?: string | null;
  reporter: {
    id: number;
    name: string;
    email: string | null;
  };
  comment: {
    id: number;
    content: string;
    isDeleted: boolean;
    createdAt: string;
    author: {
      id: number;
      name: string;
      email: string | null;
    };
    chapter: {
      id: number;
      number: number;
      title: string;
      novelId: number;
    } | null;
  };
};

type GetMeResponse = {
  message: string;
  user: ProfileUser;
};

type UpdateMePayload = {
  nickName?: string;
  bio?: string;
  favoriteGenres?: string[];
  marketingConsent?: boolean;
  novelUpdateNotificationEnabled?: boolean;
};

type LoginPayload = {
  email: string;
  password: string;
  saveId?: boolean;
  autoLogin?: boolean;
};

type LoginResponse = {
  message: string;
  redirectTo?: string;
  user: ProfileUser;
  tokens: {
    accessToken: string;
    refreshToken: string;
    autoLogin: boolean;
  };
  preferences?: {
    saveId: boolean;
    autoLogin: boolean;
  };
};

type SignupPayload = {
  email: string;
  password: string;
  name: string;
  birthDate: string;
  gender: 'NONE' | 'MALE' | 'FEMALE';
  referralCode?: string;
  marketingConsent: boolean;
  privacyConsent: boolean;
};

type EmailPreview = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

type SignupResponse = {
  message: string;
  redirectTo?: string;
  user: ProfileUser;
  emailPreview?: EmailPreview;
};

type ResendVerificationEmailResponse = {
  message: string;
  emailPreview?: EmailPreview;
};

export type ChapterNovel = {
  id: number;
  title: string;
  summary: string | null;
  description: string | null;
  coverImageUrl: string | null;
  status: string;
  visibility: string;
  authorId: number;
  authorName: string;
  chapterCount: number;
  publishedChapterCount: number;
  likeCount: number;
  viewCount: number;
  ageRating: string;
  episodes: number;
  serialSchedule: {
    type: string;
    days: string[];
  };
};

export type ChapterListItem = {
  id: number;
  novelId: number;
  number: number;
  title: string;
  summary: string | null;
  isFree: boolean;
  price: number;
  status: string;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  views: number;
  likes: number;
  comments: number;
};

export type ChapterDetail = {
  id: number;
  novelId: number;
  authorId: number;
  number: number;
  title: string;
  content: string;
  summary: string | null;
  thumbnailImageUrl: string | null;
  wordCount: number;
  isFree: boolean;
  price: number;
  isUnlocked?: boolean;
  locked?: boolean;
  canPurchase?: boolean;
  status: string;
  publishedAt: string | null;
  scheduledAt: string | null;
  createdAt: string;
  updatedAt: string;
  views: number;
  likes: number;
  comments: number;
  author: {
    id: number;
    name: string;
    profileImageUrl: string | null;
  };
};

export type ManagedNovel = {
  id: number;
  title: string;
  slug: string;
  genre: string;
  genres: string[];
  tags: string[];
  description: string | null;
  summary: string | null;
  coverImageUrl: string | null;
  status: string;
  visibility: string;
  serialSchedule: {
    type: string;
    days: string[];
  };
  monetizationType: 'FREE' | 'PAID';
  ageRating: number;
  chapterCount: number;
  publishedChapterCount: number;
  views: number;
  likes: number;
  bookmarks: number;
  comments: number;
  author: {
    id: number;
    name: string;
  };
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  completedAt: string | null;
};

export type NovelWritePayload = {
  title: string;
  genre: string;
  description: string;
  coverImageUrl?: string;
  tags?: string[];
  serialScheduleType?: 'FREE' | 'DAILY' | 'WEEKLY';
  serialScheduleDays?: string[];
  status?: 'DRAFT' | 'ONGOING' | 'HIATUS' | 'COMPLETED' | 'HIDDEN';
  visibility?: 'PUBLIC' | 'UNLISTED' | 'PRIVATE';
  ageRating?: number;
};

export const uploadApi = {
  async uploadImage(file: File) {
    const formData = new FormData();
    formData.append('image', file);

    return request<ImageUploadResponse>('/uploads', {
      method: 'POST',
      body: formData,
    });
  },
};

export type PublicNovel = {
  id: number;
  title: string;
  author: string;
  genre: string;
  cover: string | null;
  description: string | null;
  views: number;
  likes: number;
  episodes: number;
  status: 'ongoing' | 'completed';
  tags: string[];
  serialSchedule: {
    type: string;
    days?: string[];
  };
};

export type FavoriteNovel = PublicNovel & {
  addedAt: string;
  source: 'LIKE' | 'BOOKMARK';
};

export type ReaderComment = {
  id: number;
  episodeId: number | null;
  novelId: number | null;
  episodeNumber: number;
  userId: number;
  userName: string;
  userAvatar?: string | null;
  userRank?: {
    level: number;
    title: string;
    icon: string;
    color: string;
  };
  content: string;
  createdAt: string;
  updatedAt?: string;
  likes: number;
  isDeleted?: boolean;
  isLiked?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
};

export type ChapterWritePayload = {
  title: string;
  content: string;
  summary?: string;
  thumbnailImageUrl?: string;
  isFree?: boolean;
  price?: number;
  status?: 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'ARCHIVED';
  scheduledAt?: string;
  number?: number;
};

type PublicChapterListResponse = {
  message: string;
  novel: ChapterNovel;
  chapters: ChapterListItem[];
};

type PublicChapterDetailResponse = {
  message: string;
  novel: ChapterNovel;
  chapter: ChapterDetail;
  purchase: {
    purchasedAt: string;
    price: number;
    freeUsed: number;
    chargedUsed: number;
  } | null;
  navigation: {
    previousNumber: number | null;
    nextNumber: number | null;
  };
};

type PublicNovelListResponse = {
  message: string;
  novels: PublicNovel[];
};

type HomeNovelSectionsResponse = {
  message: string;
  genres: string[];
  sections: {
    popular: PublicNovel[];
    recent: PublicNovel[];
    ranking: PublicNovel[];
  };
};

type PublicNovelDetailResponse = {
  message: string;
  novel: PublicNovel;
};

type ChapterCommentsResponse = {
  message: string;
  comments: ReaderComment[];
};

type CommentResponse = {
  message: string;
  comment: ReaderComment;
};

type CommentActionResponse = {
  message: string;
};

type CommentReportListResponse = {
  message: string;
  reports: CommentReport[];
};

type CommentReportResponse = {
  message: string;
  report: CommentReport;
};

type ChapterPurchaseResponse = {
  message: string;
  purchase: {
    purchasedAt: string;
    price: number;
    freeUsed: number;
    chargedUsed: number;
  };
};

type PrepareMoneyChargeResponse = {
  message: string;
  charge: {
    paymentId: string;
    amount: number;
    orderName: string;
  };
  portone: {
    storeId: string;
    channelKey: string;
    paymentId: string;
    orderName: string;
    totalAmount: number;
    currency: 'CURRENCY_KRW';
    payMethod: 'CARD' | 'MOBILE';
    customer: {
      fullName: string;
      email: string;
    };
  };
};

type CompleteMoneyChargeResponse = {
  message: string;
  charge: MoneyCharge;
};

type MoneyChargeListResponse = {
  message: string;
  charges: MoneyCharge[];
  expiringFreeMoneyGrants: ExpiringFreeMoneyGrant[];
};

type ToggleLikeResponse = {
  message: string;
  liked: boolean;
  likeCount: number;
};

type ToggleBookmarkResponse = {
  message: string;
  bookmarked: boolean;
  bookmarkCount: number;
};

type ManagedNovelListResponse = {
  message: string;
  novels: ManagedNovel[];
};

type FavoriteNovelListResponse = {
  message: string;
  likedNovels: FavoriteNovel[];
  bookmarkedNovels: FavoriteNovel[];
};

type ManagedNovelResponse = {
  message: string;
  novel: ManagedNovel;
};

type ManagedChapterListResponse = {
  message: string;
  novel: {
    id: number;
    title: string;
    authorId: number;
  };
  chapters: ChapterListItem[];
};

type ManagedChapterResponse = {
  message: string;
  novel: ChapterNovel;
  chapter: ChapterDetail;
};

type NotificationItem = {
  id: number;
  type: 'NOVEL_NEW_CHAPTER';
  title: string;
  message: string;
  link?: string | null;
  isRead: boolean;
  createdAt: string;
  readAt?: string | null;
};

type NotificationListResponse = {
  message: string;
  notifications: NotificationItem[];
};

const normalizeProfileUser = (user: ProfileUser): ProfileUser => ({
  ...user,
  profileImageUrl: toAbsoluteAssetUrl(user.profileImageUrl),
});

const normalizeGetMeResponse = (response: GetMeResponse): GetMeResponse => ({
  ...response,
  user: normalizeProfileUser(response.user),
});

export const userApi = {
  getMe: async () =>
    normalizeGetMeResponse(
      await requestWithFallback<GetMeResponse>(['/users/me', '/auth/me'])
    ),
  updateMe: (payload: UpdateMePayload) =>
    requestWithFallback<GetMeResponse>(['/users/me', '/auth/me'], {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }).then(normalizeGetMeResponse),
  uploadAvatar: (file: File) => {
    const formData = new FormData();
    formData.append('avatar', file);
    return requestWithFallback<GetMeResponse>(
      ['/users/me/avatar', '/auth/me/avatar'],
      {
        method: 'POST',
        body: formData,
      }
    ).then(normalizeGetMeResponse);
  },
  verifyIdentity: () =>
    request<GetMeResponse>('/users/me/identity-verification', {
      method: 'POST',
      body: JSON.stringify({}),
    }).then(normalizeGetMeResponse),
  verifyAdult: () =>
    request<GetMeResponse>('/users/me/adult-verification', {
      method: 'POST',
      body: JSON.stringify({}),
    }).then(normalizeGetMeResponse),
  linkSocialAccount: (provider: 'GOOGLE' | 'NAVER' | 'KAKAO') =>
    request<GetMeResponse>(`/users/me/social-accounts/${provider}`, {
      method: 'POST',
      body: JSON.stringify({}),
    }).then(normalizeGetMeResponse),
  unlinkSocialAccount: (provider: 'GOOGLE' | 'NAVER' | 'KAKAO') =>
    request<GetMeResponse>(`/users/me/social-accounts/${provider}`, {
      method: 'DELETE',
    }).then(normalizeGetMeResponse),
  registerReferralCode: (referralCode: string) =>
    request<GetMeResponse>('/users/me/referral-code', {
      method: 'POST',
      body: JSON.stringify({ referralCode }),
    }).then(normalizeGetMeResponse),
  deleteMe: (confirmationText: string) =>
    request<ActionMessageResponse>('/users/me', {
      method: 'DELETE',
      body: JSON.stringify({ confirmationText }),
    }),
  listNotifications: () =>
    request<NotificationListResponse>('/users/me/notifications'),
  readNotification: (notificationId: number) =>
    request<ActionMessageResponse>(`/users/me/notifications/${notificationId}/read`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  readAllNotifications: () =>
    request<ActionMessageResponse>('/users/me/notifications/read-all', {
      method: 'POST',
      body: JSON.stringify({}),
    }),
};

export const authApi = {
  signup: (payload: SignupPayload) =>
    request<SignupResponse>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).then((response) => ({
      ...response,
      user: normalizeProfileUser(response.user),
    })),
  resendVerificationEmail: (email: string) =>
    request<ResendVerificationEmailResponse>('/auth/verify-email/resend', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  changePassword: (payload: {
    currentPassword: string;
    newPassword: string;
  }) =>
    request<ActionMessageResponse>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: LoginPayload) =>
    request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).then((response) => ({
      ...response,
      user: normalizeProfileUser(response.user),
    })),
  logout: () =>
    request<{ message: string; redirectTo?: string }>('/auth/logout', {
      method: 'POST',
      body: JSON.stringify({}),
    }),
};

export const chapterApi = {
  listPublicByNovel: (novelId: number, sort: 'latest' | 'oldest' = 'latest') =>
    request<PublicChapterListResponse>(
      `/novels/${novelId}/chapters?sort=${sort}`
    ),
  getPublicChapter: (novelId: number, chapterNumber: number) =>
    request<PublicChapterDetailResponse>(
      `/novels/${novelId}/chapters/${chapterNumber}`
    ),
  purchase: (chapterId: number) =>
    request<ChapterPurchaseResponse>(`/chapters/${chapterId}/purchase`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
};

export const publicNovelApi = {
  list: (params?: { genre?: string; sort?: 'popular' | 'likes' | 'recent' }) => {
    const query = new URLSearchParams();
    if (params?.genre) query.set('genre', params.genre);
    if (params?.sort) query.set('sort', params.sort);

    const suffix = query.toString();
    return request<PublicNovelListResponse>(`/novels${suffix ? `?${suffix}` : ''}`);
  },
  home: () => request<HomeNovelSectionsResponse>('/novels/home'),
  getById: (novelId: number) => request<PublicNovelDetailResponse>(`/novels/${novelId}`),
};

export const novelManageApi = {
  listFavorites: () => request<FavoriteNovelListResponse>('/me/favorites'),
  listMine: () => request<ManagedNovelListResponse>('/me/novels'),
  getMine: (novelId: number) => request<ManagedNovelResponse>(`/me/novels/${novelId}`),
  create: (payload: NovelWritePayload) =>
    request<ManagedNovelResponse>('/me/novels', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (novelId: number, payload: Partial<NovelWritePayload>) =>
    request<ManagedNovelResponse>(`/me/novels/${novelId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  remove: (novelId: number) =>
    request<{ message: string }>(`/me/novels/${novelId}`, {
      method: 'DELETE',
    }),
};

export const chapterManageApi = {
  listByNovel: (novelId: number) =>
    request<ManagedChapterListResponse>(`/me/novels/${novelId}/chapters`),
  getById: (chapterId: number) =>
    request<ManagedChapterResponse>(`/me/chapters/${chapterId}`),
  create: (novelId: number, payload: ChapterWritePayload) =>
    request<ManagedChapterResponse>(`/me/novels/${novelId}/chapters`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (chapterId: number, payload: Partial<ChapterWritePayload>) =>
    request<ManagedChapterResponse>(`/me/chapters/${chapterId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  remove: (chapterId: number) =>
    request<{ message: string }>(`/me/chapters/${chapterId}`, {
      method: 'DELETE',
    }),
};

export const commentApi = {
  listByChapter: (chapterId: number) =>
    request<ChapterCommentsResponse>(`/chapters/${chapterId}/comments`),
  create: (chapterId: number, content: string) =>
    request<CommentResponse>(`/chapters/${chapterId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),
  update: (commentId: number, content: string) =>
    request<CommentResponse>(`/comments/${commentId}`, {
      method: 'PATCH',
      body: JSON.stringify({ content }),
    }),
  remove: (commentId: number) =>
    request<CommentResponse>(`/comments/${commentId}`, {
      method: 'DELETE',
    }),
  report: (commentId: number, reason: string) =>
    request<CommentActionResponse>(`/comments/${commentId}/report`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  block: (commentId: number) =>
    request<CommentActionResponse>(`/comments/${commentId}/block`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  unblock: (commentId: number) =>
    request<CommentActionResponse>(`/comments/${commentId}/block`, {
      method: 'DELETE',
    }),
};

export const adminCommentApi = {
  listReports: (status?: 'PENDING' | 'RESOLVED' | 'REJECTED') =>
    request<CommentReportListResponse>(
      `/admin/comment-reports${status ? `?status=${status}` : ''}`
    ),
  resolveReport: (reportId: number, status: 'RESOLVED' | 'REJECTED') =>
    request<CommentReportResponse>(`/admin/comment-reports/${reportId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteComment: (commentId: number) =>
    request<CommentResponse>(`/admin/comments/${commentId}`, {
      method: 'DELETE',
    }),
};

export const likeApi = {
  toggleNovel: (novelId: number) =>
    request<ToggleLikeResponse>(`/novels/${novelId}/like`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  toggleNovelBookmark: (novelId: number) =>
    request<ToggleBookmarkResponse>(`/novels/${novelId}/bookmark`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  toggleChapter: (chapterId: number) =>
    request<ToggleLikeResponse>(`/chapters/${chapterId}/like`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  toggleComment: (commentId: number) =>
    request<ToggleLikeResponse>(`/comments/${commentId}/like`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
};

export const paymentApi = {
  prepareMoneyCharge: (amount: number, payMethod: 'CARD' | 'MOBILE') =>
    request<PrepareMoneyChargeResponse>('/payments/money/prepare', {
      method: 'POST',
      body: JSON.stringify({ amount, payMethod }),
    }),
  completeMoneyCharge: (paymentId: string) =>
    request<CompleteMoneyChargeResponse>('/payments/money/complete', {
      method: 'POST',
      body: JSON.stringify({ paymentId }),
    }),
  adminCreditMoney: (amount: number) =>
    request<CompleteMoneyChargeResponse>('/payments/money/admin-credit', {
      method: 'POST',
      body: JSON.stringify({ amount }),
    }),
  listMoneyCharges: () =>
    request<MoneyChargeListResponse>('/payments/money/charges'),
  cancelMoneyCharge: (paymentId: string, reason: string) =>
    request<CompleteMoneyChargeResponse>('/payments/money/cancel', {
      method: 'POST',
      body: JSON.stringify({ paymentId, reason }),
    }),
};
