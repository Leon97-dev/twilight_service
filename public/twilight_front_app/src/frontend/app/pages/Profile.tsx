'use client';

import { useRef, useState, useEffect, type ChangeEvent } from 'react';
import { useNavigate } from '@/src/frontend/lib/router';
import {
  User,
  Calendar,
  Heart,
  BookOpen,
  CreditCard,
  Edit2,
  LogOut,
  Settings,
  Bell,
  Shield,
  Palette,
  Camera,
  CheckCircle2,
  Circle,
  Copy,
  ChevronRight,
  Link2,
  Smartphone,
  Wallet,
  TriangleAlert,
  X,
} from 'lucide-react';
import { genres, getUserRank } from '../data/mockData';
import { useTheme } from '../context/ThemeContext';
import {
  ApiError,
  authApi,
  buildOAuthStartUrl,
  type ExpiringFreeMoneyGrant,
  type MoneyCharge,
  paymentApi,
  toAbsoluteAssetUrl,
  userApi,
  type ProfileUser,
} from '@/src/frontend/lib/api';

type LocalProfileUser = {
  email: string;
  name: string;
  role?: string;
  nickName?: string;
  avatar?: string;
  joinedAt?: string;
  favoriteGenres?: string[];
  bio?: string;
  rank?: {
    level: number;
    title: string;
    icon: string;
    color: string;
  };
  readCount?: number;
  visitCount?: number;
  likedNovelCount?: number;
  referralCode?: string;
  referredById?: number | null;
  referralBenefitGranted?: boolean;
  referralStats?: {
    rewardCount: number;
    rewardLimit: number;
    remainingSlots: number;
  };
  money?: {
    total: number;
    charged: number;
    free: number;
  };
  socialAccounts?: {
    provider: string;
    providerUserId: string;
    email: string | null;
  }[];
  isIdentityVerified?: boolean;
  isAdultVerified?: boolean;
  novelUpdateNotificationEnabled?: boolean;
};

const PORTONE_SCRIPT_SRC = 'https://cdn.portone.io/v2/browser-sdk.js';

const ensurePortOneScript = async () => {
  if (typeof window === 'undefined') {
    throw new Error('브라우저 환경에서만 결제를 실행할 수 있습니다.');
  }

  if ('PortOne' in window) {
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector(
      `script[src="${PORTONE_SCRIPT_SRC}"]`
    ) as HTMLScriptElement | null;

    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('PortOne 스크립트를 불러오지 못했습니다.')),
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = PORTONE_SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error('PortOne 스크립트를 불러오지 못했습니다.'));
    document.head.appendChild(script);
  });
};

const resolveProfileAssetUrl = (value: unknown) => {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  return toAbsoluteAssetUrl(value) ?? undefined;
};

const CHARGE_AMOUNT_OPTIONS = [1000, 5000, 10000, 30000, 50000, 100000];

export function Profile() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [user, setUser] = useState<LocalProfileUser | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<
    'profile' | 'settings' | 'payments'
  >('profile');
  const [editData, setEditData] = useState({
    nickName: '',
    bio: '',
    favoriteGenres: [] as string[],
  });
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isAvatarBroken, setIsAvatarBroken] = useState(false);
  const [hasCopiedReferralCode, setHasCopiedReferralCode] = useState(false);
  const [referralInput, setReferralInput] = useState('');
  const [showPasswordChangeModal, setShowPasswordChangeModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [deleteAgreementChecked, setDeleteAgreementChecked] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [showChargeModal, setShowChargeModal] = useState(false);
  const [selectedChargeAmount, setSelectedChargeAmount] = useState(1000);
  const [selectedChargeMethod, setSelectedChargeMethod] = useState<
    'CARD' | 'MOBILE'
  >('CARD');
  const [isChargingMoney, setIsChargingMoney] = useState(false);
  const [moneyCharges, setMoneyCharges] = useState<MoneyCharge[]>([]);
  const [expiringFreeMoneyGrants, setExpiringFreeMoneyGrants] = useState<
    ExpiringFreeMoneyGrant[]
  >([]);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const hydrateUser = (
    rawUser: Partial<ProfileUser> & Record<string, unknown>
  ): LocalProfileUser => {
    const readCount =
      typeof rawUser.readCount === 'number'
        ? rawUser.readCount
        : rawUser.stats &&
            typeof rawUser.stats === 'object' &&
            rawUser.stats !== null &&
            typeof (rawUser.stats as { readCount?: unknown }).readCount ===
              'number'
          ? (rawUser.stats as { readCount: number }).readCount
          : 0;
    const visitCount =
      typeof rawUser.visitCount === 'number'
        ? rawUser.visitCount
        : rawUser.stats &&
            typeof rawUser.stats === 'object' &&
            rawUser.stats !== null &&
            typeof (rawUser.stats as { visitCount?: unknown }).visitCount ===
              'number'
          ? (rawUser.stats as { visitCount: number }).visitCount
          : 0;

    const likedNovelCount =
      rawUser.stats &&
      typeof rawUser.stats === 'object' &&
      rawUser.stats !== null &&
      typeof (rawUser.stats as { likedNovelCount?: unknown })
        .likedNovelCount === 'number'
        ? (rawUser.stats as { likedNovelCount: number }).likedNovelCount
        : 0;

    const normalized: LocalProfileUser = {
      email: String(rawUser.email ?? ''),
      name: String(rawUser.name ?? ''),
      role: typeof rawUser.role === 'string' ? rawUser.role : undefined,
      nickName: rawUser.nickName ? String(rawUser.nickName) : '',
      avatar: resolveProfileAssetUrl(rawUser.profileImageUrl ?? rawUser.avatar),
      joinedAt: String(
        rawUser.joinedAt ?? rawUser.createdAt ?? new Date().toISOString()
      ),
      favoriteGenres: Array.isArray(rawUser.favoriteGenres)
        ? rawUser.favoriteGenres.map(String)
        : [],
      bio: rawUser.bio ? String(rawUser.bio) : '',
      rank:
        rawUser.rank && typeof rawUser.rank === 'object'
          ? (rawUser.rank as LocalProfileUser['rank'])
          : getUserRank(readCount, visitCount),
      readCount,
      visitCount,
      likedNovelCount,
      money:
        rawUser.money &&
        typeof rawUser.money === 'object' &&
        rawUser.money !== null &&
        typeof (rawUser.money as { total?: unknown }).total === 'number' &&
        typeof (rawUser.money as { charged?: unknown }).charged === 'number' &&
        typeof (rawUser.money as { free?: unknown }).free === 'number'
          ? {
              total: (rawUser.money as { total: number }).total,
              charged: (rawUser.money as { charged: number }).charged,
              free: (rawUser.money as { free: number }).free,
            }
          : {
              total: 0,
              charged: 0,
              free: 0,
            },
      referralCode: rawUser.referralCode ? String(rawUser.referralCode) : '',
      referredById:
        typeof rawUser.referredById === 'number' ? rawUser.referredById : null,
      referralBenefitGranted:
        typeof rawUser.referralBenefitGranted === 'boolean'
          ? rawUser.referralBenefitGranted
          : false,
      referralStats:
        rawUser.referralStats &&
        typeof rawUser.referralStats === 'object' &&
        rawUser.referralStats !== null
          ? {
              rewardCount: Number(
                (rawUser.referralStats as { rewardCount?: unknown }).rewardCount ?? 0
              ),
              rewardLimit: Number(
                (rawUser.referralStats as { rewardLimit?: unknown }).rewardLimit ?? 10
              ),
              remainingSlots: Number(
                (rawUser.referralStats as { remainingSlots?: unknown })
                  .remainingSlots ?? 10
              ),
            }
          : {
              rewardCount: 0,
              rewardLimit: 10,
              remainingSlots: 10,
            },
      socialAccounts: Array.isArray(rawUser.socialAccounts)
        ? rawUser.socialAccounts
            .filter(
              (
                account
              ): account is {
                provider: string;
                providerUserId: string;
                email: string | null;
              } =>
                typeof account === 'object' &&
                account !== null &&
                'provider' in account &&
                typeof account.provider === 'string' &&
                'providerUserId' in account &&
                typeof account.providerUserId === 'string'
            )
            .map((account) => ({
              provider: account.provider,
              providerUserId: account.providerUserId,
              email:
                typeof account.email === 'string' ? account.email : null,
            }))
        : [],
      novelUpdateNotificationEnabled:
        typeof rawUser.novelUpdateNotificationEnabled === 'boolean'
          ? rawUser.novelUpdateNotificationEnabled
          : true,
      isIdentityVerified:
        typeof rawUser.isIdentityVerified === 'boolean'
          ? rawUser.isIdentityVerified
          : false,
      isAdultVerified:
        typeof rawUser.isAdultVerified === 'boolean'
          ? rawUser.isAdultVerified
          : false,
    };

    return normalized;
  };

  useEffect(() => {
    setIsAvatarBroken(false);
  }, [user?.avatar]);

  useEffect(() => {
    let mounted = true;

    const applyUser = (nextUser: LocalProfileUser) => {
      if (!mounted) return;
      setUser(nextUser);
      setEditData({
        nickName: nextUser.nickName || '',
        bio: nextUser.bio || '',
        favoriteGenres: nextUser.favoriteGenres || [],
      });
      setReferralInput('');
    };

    const loadProfile = async () => {
      const userData = localStorage.getItem('user');

      try {
        const result = await userApi.getMe();
        const normalized = hydrateUser(result.user);
        try {
          const chargeResult = await paymentApi.listMoneyCharges();
          if (mounted) {
            setMoneyCharges(chargeResult.charges);
            setExpiringFreeMoneyGrants(chargeResult.expiringFreeMoneyGrants);
          }
        } catch {
          if (mounted) {
            setMoneyCharges([]);
            setExpiringFreeMoneyGrants([]);
          }
        }
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('user', JSON.stringify(normalized));
        applyUser(normalized);
        return;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          if (userData) {
            try {
              const parsedUser = JSON.parse(userData) as Record<
                string,
                unknown
              >;
              applyUser(hydrateUser(parsedUser));
              return;
            } catch {
              // ignore parse error
            }
          }
          localStorage.removeItem('isLoggedIn');
          localStorage.removeItem('user');
          localStorage.removeItem('twilight_access_token');
          navigate('/login');
          return;
        }
      }
      if (userData) {
        try {
          const parsedUser = JSON.parse(userData) as Record<string, unknown>;
          applyUser(hydrateUser(parsedUser));
          return;
        } catch {
          // ignore parse error
        }
      }

      navigate('/login');
    };

    void loadProfile();

    return () => {
      mounted = false;
    };
  }, []);

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {
      // 쿠키가 이미 만료된 경우에도 로컬 정리는 진행
    }
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('user');
    localStorage.removeItem('twilight_access_token');
    alert('로그아웃 되었습니다.');
    navigate('/login');
  };

  const handleSave = async () => {
    if (!user) return;

    try {
      const result = await userApi.updateMe({
        nickName: editData.nickName,
        bio: editData.bio,
        favoriteGenres: editData.favoriteGenres,
      });
      const normalized = hydrateUser(result.user);
      setIsAvatarBroken(false);
      setUser(normalized);
      localStorage.setItem('user', JSON.stringify(normalized));
      setIsEditing(false);
      alert('프로필이 수정되었습니다.');
      return;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        alert('로그인이 만료되어 다시 로그인해 주세요.');
        localStorage.removeItem('twilight_access_token');
        navigate('/login');
        return;
      }
      if (error instanceof ApiError) {
        alert(`프로필 수정 실패: ${error.message}`);
        return;
      }
    }

    alert('프로필 수정에 실패했습니다. 잠시 후 다시 시도해 주세요.');
  };

  const toggleGenre = (genre: string) => {
    if (editData.favoriteGenres.includes(genre)) {
      setEditData({
        ...editData,
        favoriteGenres: editData.favoriteGenres.filter((g) => g !== genre),
      });
    } else {
      setEditData({
        ...editData,
        favoriteGenres: [...editData.favoriteGenres, genre],
      });
    }
  };

  const handleAvatarButtonClick = () => {
    if (!isEditing || isUploadingAvatar) return;
    avatarInputRef.current?.click();
  };

  const handleAvatarFileChange = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      setIsUploadingAvatar(true);
      const result = await userApi.uploadAvatar(file);
      const normalized = hydrateUser(result.user);
      setIsAvatarBroken(false);
      setUser(normalized);
      localStorage.setItem('user', JSON.stringify(normalized));
      alert('프로필 사진이 업로드되었습니다.');
    } catch (error) {
      if (error instanceof ApiError) {
        alert(`프로필 사진 업로드 실패: ${error.message}`);
        return;
      }
      alert('프로필 사진 업로드에 실패했습니다.');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <p className="text-muted-foreground">로딩 중...</p>
      </div>
    );
  }

  const displayNickName = user.nickName || user.name;
  const primarySocialAccount = user.socialAccounts?.[0];
  const connectedSocialLabel = primarySocialAccount
    ? ({
        google: '구글',
        naver: '네이버',
        kakao: '카카오',
      }[primarySocialAccount.provider.toLowerCase()] ??
      primarySocialAccount.provider)
    : '미연동';
  const openBadgeGuide = () => {
    navigate('/badge-guide');
  };
  const formatMoney = (amount: number) => amount.toLocaleString('ko-KR');

  const handleCopyReferralCode = async () => {
    if (!user.referralCode) return;
    try {
      await navigator.clipboard.writeText(user.referralCode);
      setHasCopiedReferralCode(true);
      window.setTimeout(() => setHasCopiedReferralCode(false), 1800);
    } catch {
      alert('추천코드 복사에 실패했습니다.');
    }
  };

  const handleRegisterReferralCode = async () => {
    const normalizedCode = referralInput.trim().toUpperCase();

    if (!normalizedCode) {
      alert('등록할 추천인 코드를 입력해 주세요.');
      return;
    }

    try {
      const result = await userApi.registerReferralCode(normalizedCode);
      applyUpdatedUser(result.user);
      setReferralInput('');
      alert(result.message);
    } catch (error) {
      if (error instanceof ApiError) {
        alert(`추천인 코드 등록 실패: ${error.message}`);
        return;
      }
      alert('추천인 코드 등록에 실패했습니다.');
    }
  };

  const applyUpdatedUser = (rawUser: ProfileUser) => {
    const normalized = hydrateUser(rawUser);
    setUser(normalized);
    localStorage.setItem('user', JSON.stringify(normalized));
  };

  const syncPaymentState = async () => {
    const [chargeResult, meResult] = await Promise.all([
      paymentApi.listMoneyCharges(),
      userApi.getMe(),
    ]);

    setMoneyCharges(chargeResult.charges);
    setExpiringFreeMoneyGrants(chargeResult.expiringFreeMoneyGrants);
    applyUpdatedUser(meResult.user);
  };

  const openChargeModal = () => {
    setSelectedChargeAmount(1000);
    setSelectedChargeMethod('CARD');
    setShowChargeModal(true);
  };

  const closeChargeModal = () => {
    if (isChargingMoney) return;
    setShowChargeModal(false);
  };

  const handleChargeMoney = async () => {
    if (
      !Number.isInteger(selectedChargeAmount) ||
      selectedChargeAmount < 1000
    ) {
      alert('충전 금액은 1,000원 이상 정수여야 합니다.');
      return;
    }

    try {
      setIsChargingMoney(true);
      const prepared = await paymentApi.prepareMoneyCharge(
        selectedChargeAmount,
        selectedChargeMethod
      );
      await ensurePortOneScript();

      const requestPayment = (window as typeof window & {
        PortOne?: {
          requestPayment: (payload: unknown) => Promise<{
            code?: string;
            message?: string;
            paymentId?: string;
          }>;
        };
      }).PortOne?.requestPayment;

      if (!requestPayment) {
        throw new Error('PortOne 브라우저 SDK를 사용할 수 없습니다.');
      }

      const result = await requestPayment(prepared.portone);
      if (result?.code) {
        throw new Error(result.message || '결제가 취소되었거나 실패했습니다.');
      }

      const paymentId = result?.paymentId ?? prepared.charge.paymentId;
      const completed = await paymentApi.completeMoneyCharge(paymentId);
      await syncPaymentState();
      setShowChargeModal(false);

      alert(completed.message);
    } catch (error) {
      if (error instanceof ApiError) {
        alert(`머니 충전 실패: ${error.message}`);
        return;
      }
      alert(error instanceof Error ? error.message : '머니 충전에 실패했습니다.');
    } finally {
      setIsChargingMoney(false);
    }
  };

  const handleAdminTestCredit = async () => {
    try {
      setIsChargingMoney(true);
      const result = await paymentApi.adminCreditMoney(selectedChargeAmount);
      await syncPaymentState();
      setShowChargeModal(false);
      alert(result.message);
    } catch (error) {
      if (error instanceof ApiError) {
        alert(`테스트 충전 실패: ${error.message}`);
        return;
      }
      alert('테스트 충전에 실패했습니다.');
    } finally {
      setIsChargingMoney(false);
    }
  };

  const handleCancelMoneyCharge = async (paymentId: string) => {
    const reason = window.prompt('환불 사유를 입력해 주세요.', '고객 요청');
    if (!reason) {
      return;
    }

    try {
      const result = await paymentApi.cancelMoneyCharge(paymentId, reason);
      await syncPaymentState();
      alert(result.message);
    } catch (error) {
      if (error instanceof ApiError) {
        alert(`환불 실패: ${error.message}`);
        return;
      }
      alert('환불 처리에 실패했습니다.');
    }
  };

  const handleIdentityVerification = async () => {
    try {
      const result = await userApi.verifyIdentity();
      applyUpdatedUser(result.user);
      alert('본인 인증이 완료되었습니다.');
    } catch (error) {
      if (error instanceof ApiError) {
        alert(`본인 인증 처리 실패: ${error.message}`);
        return;
      }
      alert('본인 인증 처리에 실패했습니다.');
    }
  };

  const handleAdultVerification = async () => {
    try {
      const result = await userApi.verifyAdult();
      applyUpdatedUser(result.user);
      alert('성인 인증이 완료되었습니다.');
    } catch (error) {
      if (error instanceof ApiError) {
        alert(`성인 인증 처리 실패: ${error.message}`);
        return;
      }
      alert('성인 인증 처리에 실패했습니다.');
    }
  };

  const handleSocialAccountToggle = async () => {
    const provider = (primarySocialAccount?.provider ?? 'NAVER') as
      | 'GOOGLE'
      | 'NAVER'
      | 'KAKAO';

    if (!primarySocialAccount) {
      window.location.href = buildOAuthStartUrl(
        provider.toLowerCase() as 'google' | 'naver' | 'kakao',
        'link',
        '/profile'
      );
      return;
    }

    try {
      const result = await userApi.unlinkSocialAccount(provider);
      applyUpdatedUser(result.user);
      alert('SNS 연동이 해제되었습니다.');
    } catch (error) {
      if (error instanceof ApiError) {
        alert(`SNS 연동 처리 실패: ${error.message}`);
        return;
      }
      alert('SNS 연동 처리에 실패했습니다.');
    }
  };

  const handleNotificationToggle = async (enabled: boolean) => {
    try {
      const result = await userApi.updateMe({
        novelUpdateNotificationEnabled: enabled,
      });
      applyUpdatedUser(result.user);
    } catch (error) {
      if (error instanceof ApiError) {
        alert(`알림 설정 저장 실패: ${error.message}`);
        return;
      }
      alert('알림 설정 저장에 실패했습니다.');
    }
  };

  const openPasswordChangeModal = () => {
    setPasswordForm({
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    });
    setShowPasswordChangeModal(true);
  };

  const closePasswordChangeModal = () => {
    setShowPasswordChangeModal(false);
  };

  const handlePasswordChange = () => {
    void (async () => {
      if (!passwordForm.currentPassword || !passwordForm.newPassword) {
        alert('현재 비밀번호와 새 비밀번호를 모두 입력해 주세요.');
        return;
      }

      if (passwordForm.newPassword !== passwordForm.confirmPassword) {
        alert('새 비밀번호 확인이 일치하지 않습니다.');
        return;
      }

      try {
        const result = await authApi.changePassword({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        });
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('user');
        localStorage.removeItem('twilight_access_token');
        alert(`${result.message} 다시 로그인해 주세요.`);
        setShowPasswordChangeModal(false);
        navigate('/login');
      } catch (error) {
        if (error instanceof ApiError) {
          alert(`비밀번호 변경 실패: ${error.message}`);
          return;
        }
        alert('비밀번호 변경 처리 중 오류가 발생했습니다.');
      }
    })();
  };

  const openDeleteAccountModal = () => {
    setDeleteAgreementChecked(false);
    setDeleteConfirmText('');
    setShowDeleteAccountModal(true);
  };

  const closeDeleteAccountModal = () => {
    setShowDeleteAccountModal(false);
  };

  const handleDeleteAccountRequest = () => {
    void (async () => {
      try {
        const result = await userApi.deleteMe(deleteConfirmText.trim());
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('user');
        localStorage.removeItem('twilight_access_token');
        localStorage.removeItem('signupDraft');
        alert(result.message);
        setShowDeleteAccountModal(false);
        navigate(result.redirectTo || '/login');
      } catch (error) {
        if (error instanceof ApiError) {
          alert(`계정 삭제 실패: ${error.message}`);
          return;
        }
        alert('계정 삭제 처리 중 오류가 발생했습니다.');
      }
    })();
  };

  const canSubmitDeleteRequest =
    deleteAgreementChecked && deleteConfirmText.trim() === '탈퇴';
  const isAdminUser = user.role === 'ADMIN' || user.role === 'SUPER_ADMIN';
  const isLocalhost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1');

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-lg">
        {/* Header */}
        <div className="relative h-32 bg-gradient-to-r from-[#7D53DE] to-[#34F6F2]">
          <div className="absolute -bottom-16 left-8">
            <div className="relative w-32 h-32 rounded-full border-4 border-card bg-muted shadow-xl overflow-visible">
              <div className="h-full w-full rounded-full overflow-hidden">
                {user.avatar && !isAvatarBroken ? (
                  <img
                    src={user.avatar}
                    alt={displayNickName}
                    className="w-full h-full object-cover"
                    onError={() => setIsAvatarBroken(true)}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <User className="w-16 h-16 text-muted-foreground" />
                  </div>
                )}
              </div>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarFileChange}
              />
              {isEditing ? (
                <button
                  type="button"
                  onClick={handleAvatarButtonClick}
                  disabled={isUploadingAvatar}
                  className="absolute -bottom-1 -right-1 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/60 bg-black/65 text-white transition-colors hover:bg-black/75 disabled:cursor-not-allowed disabled:opacity-60"
                  aria-label="프로필 이미지 수정"
                >
                  <Camera className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="pt-20 px-8 border-b border-border">
          <div className="flex gap-4">
            <button
              onClick={() => setActiveTab('profile')}
              className={`pb-4 px-2 font-medium transition-colors border-b-2 ${
                activeTab === 'profile'
                  ? 'text-primary border-primary'
                  : 'text-muted-foreground border-transparent hover:text-foreground'
              }`}
            >
              <div className="flex items-center gap-2">
                <User className="w-4 h-4" />내 프로필
              </div>
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`pb-4 px-2 font-medium transition-colors border-b-2 ${
                activeTab === 'settings'
                  ? 'text-primary border-primary'
                  : 'text-muted-foreground border-transparent hover:text-foreground'
              }`}
            >
              <div className="flex items-center gap-2">
                <Settings className="w-4 h-4" />
                설정
              </div>
            </button>
            <button
              onClick={() => setActiveTab('payments')}
              className={`pb-4 px-2 font-medium transition-colors border-b-2 ${
                activeTab === 'payments'
                  ? 'text-primary border-primary'
                  : 'text-muted-foreground border-transparent hover:text-foreground'
              }`}
            >
              <div className="flex items-center gap-2">
                <Wallet className="w-4 h-4" />
                충전 내역
              </div>
            </button>
          </div>
        </div>

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <div className="p-8">
            <div className="flex items-start justify-between mb-6">
              <div className="flex-1">
                {isEditing ? (
                  <input
                    type="text"
                    value={editData.nickName}
                    onChange={(e) =>
                      setEditData({ ...editData, nickName: e.target.value })
                    }
                    className="text-3xl font-bold text-foreground bg-input border border-border rounded px-3 py-1 focus:outline-none focus:border-primary"
                  />
                ) : (
                  <div className="flex items-center gap-3 mb-2">
                    <h1 className="text-3xl font-bold text-foreground">
                      {displayNickName}
                    </h1>
                    {user.rank && (
                      <button
                        type="button"
                        onClick={openBadgeGuide}
                        className="flex items-center gap-2 rounded-lg px-1 py-0.5 transition-colors hover:bg-muted/50"
                      >
                        <span
                          className="text-2xl"
                          title={user.rank.title}
                          style={{
                            filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
                          }}
                        >
                          {user.rank.icon}
                        </span>
                        <span
                          className="text-sm px-3 py-1 rounded-lg font-semibold"
                          style={{
                            backgroundColor: `${user.rank.color}20`,
                            color: user.rank.color,
                            border: `1.5px solid ${user.rank.color}40`,
                          }}
                        >
                          {user.rank.icon} {user.rank.title}
                        </span>
                      </button>
                    )}
                  </div>
                )}
                <div className="flex items-center gap-4 mt-2 text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4" />
                    {new Date(
                      user.joinedAt || new Date().toISOString()
                    ).toLocaleDateString('ko-KR')}{' '}
                    가입
                  </span>
                </div>
              </div>

              <div className="flex gap-2">
                {isEditing ? (
                  <>
                    <button
                      onClick={handleSave}
                      className="px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg transition-colors shadow-lg shadow-primary/30"
                    >
                      저장
                    </button>
                    <button
                      onClick={() => setIsEditing(false)}
                      className="px-4 py-2 bg-muted hover:bg-muted/80 text-foreground rounded-lg transition-colors"
                    >
                      취소
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => setIsEditing(true)}
                      className="flex items-center gap-2 px-4 py-2 bg-muted hover:bg-muted/80 text-foreground rounded-lg transition-colors"
                    >
                      <Edit2 className="w-4 h-4" />
                      프로필 수정
                    </button>
                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-2 px-4 py-2 bg-destructive hover:bg-destructive/90 text-destructive-foreground rounded-lg transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      로그아웃
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Bio */}
            <div className="mb-6">
              <h2 className="text-foreground font-semibold mb-2">소개</h2>
              {isEditing ? (
                <textarea
                  value={editData.bio}
                  onChange={(e) =>
                    setEditData({ ...editData, bio: e.target.value })
                  }
                  rows={3}
                  className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary"
                  placeholder="자기소개를 입력하세요"
                />
              ) : (
                <p className="text-muted-foreground">
                  {user.bio || '소개가 없습니다.'}
                </p>
              )}
            </div>

            {/* Favorite Genres */}
            <div className="mb-6">
              <h2 className="text-foreground font-semibold mb-3">선호 장르</h2>
              {isEditing ? (
                <div className="flex flex-wrap gap-2">
                  {genres.map((genre) => (
                    <button
                      key={genre}
                      onClick={() => toggleGenre(genre)}
                      className={`px-4 py-2 rounded-lg transition-colors ${
                        editData.favoriteGenres.includes(genre)
                          ? 'bg-primary text-primary-foreground shadow-md'
                          : 'bg-muted text-foreground hover:bg-muted/80'
                      }`}
                    >
                      {genre}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {user.favoriteGenres && user.favoriteGenres.length > 0 ? (
                    user.favoriteGenres.map((genre: string) => (
                      <span
                        key={genre}
                        className="px-4 py-2 bg-primary/20 text-primary rounded-lg border border-primary/30"
                      >
                        {genre}
                      </span>
                    ))
                  ) : (
                    <p className="text-muted-foreground">
                      선호 장르를 선택해주세요.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-muted/50 rounded-xl p-4 text-center border border-border">
                <BookOpen className="w-6 h-6 text-primary mx-auto mb-2" />
                <div className="text-2xl font-bold text-foreground mb-1">
                  {user.readCount ?? 0}
                </div>
                <div className="text-sm text-muted-foreground">읽은 작품</div>
              </div>
              <div className="bg-muted/50 rounded-xl p-4 text-center border border-border">
                <Heart className="w-6 h-6 text-[#ff4466] mx-auto mb-2" />
                <div className="text-2xl font-bold text-foreground mb-1">
                  {user.likedNovelCount ?? 0}
                </div>
                <div className="text-sm text-muted-foreground">
                  좋아요한 작품
                </div>
              </div>
              <div className="bg-muted/50 rounded-xl p-4 text-center border border-border">
                <Calendar className="w-6 h-6 text-[#34F6F2] mx-auto mb-2" />
                <div className="text-2xl font-bold text-foreground mb-1">
                  {user.visitCount ?? 0}
                </div>
                <div className="text-sm text-muted-foreground">방문 횟수</div>
              </div>
            </div>
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <div className="p-8">
            <div className="space-y-6">
              <div className="bg-muted/30 border border-border rounded-xl p-6">
                <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(380px,0.9fr)]">
                  <div className="rounded-2xl border border-border bg-card/50 p-4">
                    <div className="space-y-4">
                      <div className="flex items-start gap-4">
                        <div className="p-3 bg-primary/15 rounded-lg">
                          <User className="w-6 h-6 text-primary" />
                        </div>
                        <div>
                          <h3 className="text-foreground font-semibold mb-1">
                            계정 정보
                          </h3>
                          <p className="text-muted-foreground text-sm leading-6">
                            민감한 정보는 설정 탭에서만 확인할 수 있습니다
                          </p>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-border bg-card/80 p-4">
                        <div className="space-y-3">
                          <div className="w-full rounded-xl border border-border/70 bg-background px-4 py-3">
                            <div className="text-xs font-medium text-muted-foreground">
                              실명
                            </div>
                            <div className="mt-1 text-xl font-semibold tracking-tight text-foreground">
                              {user.name}
                            </div>
                          </div>
                          <div className="w-full rounded-xl border border-border/70 bg-background px-4 py-3">
                            <div className="text-xs font-medium text-muted-foreground">
                              이메일 주소
                            </div>
                            <div className="mt-1 text-xl font-semibold tracking-tight text-foreground">
                              {user.email}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-border bg-background px-6 py-5 text-foreground shadow-sm">
                    <div className="mb-5 flex items-center gap-2 text-base font-semibold text-foreground">
                      <Wallet className="h-5 w-5 text-primary" />
                      머니 정보
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-end justify-between gap-4 rounded-2xl bg-muted/35 px-5 py-5">
                        <span className="text-base font-medium text-muted-foreground">
                          보유 머니
                        </span>
                        <span className="text-4xl font-bold tracking-tight text-foreground">
                          {formatMoney(user.money?.total ?? 0)}
                        </span>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-xl border border-border/70 bg-card px-4 py-4">
                          <div className="text-sm font-medium text-muted-foreground">
                            충전 머니
                          </div>
                          <div className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
                            {formatMoney(user.money?.charged ?? 0)}
                          </div>
                        </div>
                        <div className="rounded-xl border border-border/70 bg-card px-4 py-4">
                          <div className="text-sm font-medium text-muted-foreground">
                            무료 머니
                          </div>
                          <div className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
                            {formatMoney(user.money?.free ?? 0)}
                          </div>
                        </div>
                      </div>
                      <p className="border-t border-border pt-4 text-sm leading-7 text-muted-foreground">
                        유료 회차 결제 시 무료 머니가 먼저 차감됩니다.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-muted/30 border border-border rounded-xl p-6">
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
                    <div className="text-lg font-semibold text-foreground">
                      인증 및 연동
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="text-base font-semibold text-foreground">
                      본인 인증
                    </div>
                    <button
                      type="button"
                      onClick={handleIdentityVerification}
                      className={`inline-flex items-center gap-2 text-sm font-semibold ${
                        user.isIdentityVerified
                          ? 'text-[#2f7cf6]'
                          : 'text-muted-foreground hover:text-[#2f7cf6]'
                      }`}
                    >
                      {user.isIdentityVerified ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        <Circle className="h-5 w-5" />
                      )}
                      {user.isIdentityVerified ? '본인 인증 완료' : '본인 인증하기'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="text-base font-semibold text-foreground">
                      성인 인증
                    </div>
                    <button
                      type="button"
                      onClick={handleAdultVerification}
                      className={`inline-flex items-center gap-2 text-sm font-semibold ${
                        user.isAdultVerified
                          ? 'text-[#2f7cf6]'
                          : 'text-muted-foreground hover:text-[#2f7cf6]'
                      }`}
                    >
                      {user.isAdultVerified ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        <Circle className="h-5 w-5" />
                      )}
                      {user.isAdultVerified ? '성인 인증 완료' : '성인 인증하기'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="text-base font-semibold text-foreground">
                      연동 SNS
                    </div>
                    <div className="inline-flex items-center gap-3 text-sm font-semibold">
                      <span
                        className={`inline-flex items-center gap-2 rounded-full px-3 py-1 ${
                          primarySocialAccount
                            ? 'bg-primary/15 text-primary'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        <Link2 className="h-4 w-4" />
                        {connectedSocialLabel}
                      </span>
                      <button
                        type="button"
                        onClick={handleSocialAccountToggle}
                        className="inline-flex items-center gap-1 text-[#2f7cf6]"
                      >
                        {primarySocialAccount ? '연동 해지' : '네이버 연동하기'}
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="border-t border-border pt-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="text-base font-semibold text-foreground">
                          추천 코드
                        </div>
                        <div className="mt-2 flex items-center gap-3">
                          <span className="text-3xl font-bold tracking-wide text-foreground">
                            {user.referralCode || '생성 중'}
                          </span>
                          <button
                            type="button"
                            onClick={handleCopyReferralCode}
                            disabled={!user.referralCode}
                            className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[#2f7cf6] transition-colors hover:bg-[#2f7cf6]/10 disabled:cursor-not-allowed disabled:text-muted-foreground"
                          >
                            <Copy className="h-4 w-4" />
                            {hasCopiedReferralCode ? '복사됨' : '코드 복사'}
                          </button>
                        </div>
                        <p className="mt-3 text-sm leading-7 text-muted-foreground">
                          친구가 내 추천인 코드로 신규 가입하고 당일 본인 인증을 하면 바로 3,000 머니 지급됩니다
                        </p>
                        <div className="mt-3 inline-flex rounded-full bg-primary/10 px-3 py-1.5 text-sm font-semibold text-primary">
                          남은 추천 보상 인원 {user.referralStats?.rewardLimit ?? 10}명 중{' '}
                          {user.referralStats?.remainingSlots ?? 10}명
                        </div>
                        <div className="mt-5 rounded-xl border border-border bg-background/70 p-4">
                          <div className="text-sm font-semibold text-foreground">
                            상대방 추천코드 등록
                          </div>
                          <p className="mt-1 text-sm text-muted-foreground">
                            가입 시 입력하지 못한 추천코드는 여기서 한 번만 등록할 수 있습니다.
                          </p>
                          {user.referredById ? (
                            <div className="mt-3 rounded-lg bg-primary/10 px-4 py-3 text-sm font-medium text-primary">
                              추천인 코드 등록이 완료되었습니다.
                            </div>
                          ) : (
                            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                              <input
                                type="text"
                                value={referralInput}
                                onChange={(event) =>
                                  setReferralInput(
                                    event.target.value
                                      .toUpperCase()
                                      .replace(/[^A-Z0-9]/g, '')
                                      .slice(0, 5)
                                  )
                                }
                                placeholder="상대방 추천코드 5자리"
                                className="h-12 flex-1 rounded-lg border border-border bg-background px-4 text-sm font-medium tracking-[0.2em] text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
                              />
                              <button
                                type="button"
                                onClick={handleRegisterReferralCode}
                                className="h-12 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                              >
                                등록하기
                              </button>
                            </div>
                          )}
                          <p className="mt-3 text-xs leading-6 text-muted-foreground">
                            추천인 코드는 계정당 한 번만 등록할 수 있으며, 추천 보상은 가입 당일 본인 인증 완료 시에만 지급됩니다.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' ? (
                <div className="bg-muted/30 border border-border rounded-xl p-6">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-lg font-semibold text-foreground">
                        관리자 도구
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        댓글 신고 목록을 확인하고 관리자 삭제를 처리할 수 있습니다.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/admin/comments')}
                      className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                      댓글 신고 관리
                    </button>
                  </div>
                </div>
              ) : null}

              {/* Theme Setting */}
              <div className="bg-muted/30 border border-border rounded-xl p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-primary/20 rounded-lg">
                      <Palette className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-foreground font-semibold mb-1">
                        테마 설정
                      </h3>
                      <p className="text-muted-foreground text-sm">
                        라이트 모드와 다크 모드 중 원하는 테마를 선택하세요
                      </p>
                      <div className="mt-3 flex items-center gap-3">
                        <button
                          onClick={() => theme === 'dark' && toggleTheme()}
                          className={`px-4 py-2 rounded-lg transition-all ${
                            theme === 'light'
                              ? 'bg-primary text-primary-foreground shadow-md'
                              : 'bg-muted text-foreground hover:bg-muted/80'
                          }`}
                        >
                          라이트 모드
                        </button>
                        <button
                          onClick={() => theme === 'light' && toggleTheme()}
                          className={`px-4 py-2 rounded-lg transition-all ${
                            theme === 'dark'
                              ? 'bg-primary text-primary-foreground shadow-md'
                              : 'bg-muted text-foreground hover:bg-muted/80'
                          }`}
                        >
                          다크 모드
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Notification Setting */}
              <div className="bg-muted/30 border border-border rounded-xl p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-accent/20 rounded-lg">
                      <Bell className="w-6 h-6 text-accent" />
                    </div>
                    <div>
                      <h3 className="text-foreground font-semibold mb-1">
                        관심 작품 새 화 알림
                      </h3>
                      <p className="text-muted-foreground text-sm">
                        좋아요 또는 북마크한 작품의 새 화 공개 알림을 받습니다
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={user.novelUpdateNotificationEnabled ?? true}
                      onChange={(event) => {
                        void handleNotificationToggle(event.target.checked);
                      }}
                    />
                    <div className="w-11 h-6 bg-muted peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                  </label>
                </div>
              </div>

              {/* Privacy Setting */}
              <div className="bg-muted/30 border border-border rounded-xl p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-[#78E3FD]/20 rounded-lg">
                      <Shield className="w-6 h-6 text-[#78E3FD]" />
                    </div>
                    <div>
                      <h3 className="text-foreground font-semibold mb-1">
                        개인정보 보호
                      </h3>
                      <p className="text-muted-foreground text-sm">
                        내 독서 기록을 다른 사용자에게 공개할지 설정하세요
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" />
                    <div className="w-11 h-6 bg-muted peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                  </label>
                </div>
              </div>

              {/* Account Actions */}
              <div className="pt-6 border-t border-border">
                <h3 className="text-foreground font-semibold mb-4">
                  계정 관리
                </h3>
                <div className="-ml-4 space-y-3">
                  <button
                    type="button"
                    onClick={openPasswordChangeModal}
                    className="w-full px-4 py-3 text-left text-foreground hover:bg-muted rounded-lg transition-colors"
                  >
                    비밀번호 변경
                  </button>
                  <button
                    type="button"
                    onClick={openDeleteAccountModal}
                    className="w-full px-4 py-3 text-left text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                  >
                    계정 삭제
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'payments' && (
          <div className="p-8">
            <div className="space-y-6">
              <div className="overflow-hidden rounded-[28px] border border-border bg-card shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
                <div className="border-b border-border px-6 py-6">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-center gap-3">
                      <div className="rounded-2xl bg-primary/12 p-3 text-primary">
                        <Wallet className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-foreground">
                          머니 충전
                        </h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                          휴대폰 또는 신용카드로 충전할 수 있습니다.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={openChargeModal}
                      className="rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                      충전하기
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 border-b border-border bg-muted/20 px-6 py-6 md:grid-cols-3">
                  <div className="rounded-2xl border border-border bg-background px-5 py-5">
                    <div className="text-sm font-medium text-muted-foreground">
                      보유 머니
                    </div>
                    <div className="mt-3 text-2xl font-bold text-foreground">
                      {formatMoney(user.money?.total ?? 0)}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-border bg-background px-5 py-5">
                    <div className="text-sm font-medium text-muted-foreground">
                      충전 머니
                    </div>
                    <div className="mt-3 text-2xl font-bold text-foreground">
                      {formatMoney(user.money?.charged ?? 0)}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-border bg-background px-5 py-5">
                    <div className="text-sm font-medium text-muted-foreground">
                      무료 머니
                    </div>
                    <div className="mt-3 text-2xl font-bold text-foreground">
                      {formatMoney(user.money?.free ?? 0)}
                    </div>
                  </div>
                </div>

                <div className="space-y-4 px-6 py-6">
                  <div className="rounded-xl border border-border bg-card px-4 py-4">
                    <div>
                      <div className="text-base font-semibold text-foreground">
                        무료머니 만료 예정
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        가까운 만료일 순으로 무료머니 잔액을 확인할 수 있습니다.
                      </p>
                    </div>

                    <div className="mt-4 space-y-3">
                      {expiringFreeMoneyGrants.length > 0 ? (
                        expiringFreeMoneyGrants.slice(0, 5).map((grant) => (
                          <div
                            key={grant.id}
                            className="flex items-center justify-between gap-4 rounded-xl border border-border bg-background px-4 py-4"
                          >
                            <div>
                              <div className="text-sm font-semibold text-foreground">
                                {grant.description || '무료머니'}
                              </div>
                              <div className="mt-1 text-sm text-muted-foreground">
                                만료일 {new Date(grant.expiresAt).toLocaleDateString('ko-KR')}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-base font-semibold text-foreground">
                                {formatMoney(grant.remainingAmount)}
                              </div>
                              <div className="mt-1 text-sm text-muted-foreground">
                                지급 {formatMoney(grant.amount)}
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="rounded-xl border border-dashed border-border px-5 py-6 text-sm text-muted-foreground">
                          만료 예정인 무료머니가 없습니다.
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/20 px-4 py-4">
                    <div className="text-base font-semibold text-foreground">
                      이용 안내
                    </div>
                    <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                      <li>- 현재 충전 수단은 휴대폰과 신용카드만 제공합니다.</li>
                      <li>- 충전한 머니는 작품 구매에 사용할 수 있습니다.</li>
                      <li>- 무료 머니가 먼저 차감되며, 결제 완료 건만 환불 가능합니다.</li>
                    </ul>
                  </div>

                  {moneyCharges.length > 0 ? (
                    moneyCharges.map((charge) => (
                      <div
                        key={charge.paymentId}
                        className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card px-4 py-4"
                      >
                        <div>
                          <div className="text-base font-semibold text-foreground">
                            {formatMoney(charge.amount)}
                          </div>
                          <div className="mt-1 text-sm text-muted-foreground">
                            {new Date(charge.createdAt).toLocaleString('ko-KR')}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-medium text-muted-foreground">
                            {charge.status === 'CANCELED' ? '환불 완료' : charge.status}
                          </span>
                          {charge.status === 'PAID' ? (
                            <button
                              type="button"
                              onClick={() => handleCancelMoneyCharge(charge.paymentId)}
                              className="rounded-lg border border-destructive/30 px-3 py-1.5 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/10"
                            >
                              환불
                            </button>
                          ) : null}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-xl border border-dashed border-border px-5 py-6 text-sm text-muted-foreground">
                      아직 충전 내역이 없습니다.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {showChargeModal ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 px-4 py-8">
          <div className="w-full max-w-2xl overflow-hidden rounded-[30px] border border-border bg-card shadow-[0_28px_90px_rgba(15,23,42,0.35)]">
            <div className="flex items-start justify-between border-b border-border px-6 py-5">
              <div>
                <h2 className="text-3xl font-bold text-foreground">머니 충전하기</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  원하는 금액과 충전 수단을 선택해 주세요.
                </p>
              </div>
              <button
                type="button"
                onClick={closeChargeModal}
                className="rounded-xl p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="닫기"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6 px-6 py-6">
              <div className="rounded-3xl bg-muted/40 px-5 py-5">
                <div className="text-sm font-medium text-muted-foreground">나의 보유 머니</div>
                <div className="mt-3 text-3xl font-bold text-foreground">
                  {formatMoney(user.money?.total ?? 0)}
                </div>
              </div>

              <div>
                <h3 className="text-xl font-semibold text-foreground">충전 금액 선택</h3>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {CHARGE_AMOUNT_OPTIONS.map((amount) => {
                    const isSelected = selectedChargeAmount === amount;

                    return (
                      <button
                        key={amount}
                        type="button"
                        onClick={() => setSelectedChargeAmount(amount)}
                        className={`flex items-center justify-between rounded-3xl border px-6 py-5 text-left transition-colors ${
                          isSelected
                            ? 'border-primary bg-primary/8'
                            : 'border-border bg-background hover:bg-muted/40'
                        }`}
                      >
                        <span className="text-2xl font-semibold text-foreground">
                          {amount.toLocaleString('ko-KR')}원
                        </span>
                        <span className="text-lg font-semibold text-primary">
                          {amount.toLocaleString('ko-KR')} 머니
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xl font-semibold text-foreground">충전 수단 선택</h3>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {[
                    {
                      key: 'CARD' as const,
                      label: '신용카드',
                      icon: CreditCard,
                    },
                    {
                      key: 'MOBILE' as const,
                      label: '휴대폰',
                      icon: Smartphone,
                    },
                  ].map((method) => {
                    const isSelected = selectedChargeMethod === method.key;
                    const Icon = method.icon;

                    return (
                      <button
                        key={method.key}
                        type="button"
                        onClick={() => setSelectedChargeMethod(method.key)}
                        className={`flex items-center gap-3 rounded-3xl border px-5 py-5 transition-colors ${
                          isSelected
                            ? 'border-primary bg-primary/8 text-primary'
                            : 'border-border bg-background text-foreground hover:bg-muted/40'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                        <span className="text-lg font-semibold">{method.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-3xl border border-border bg-muted/20 px-5 py-5">
                <div className="text-base font-semibold text-foreground">이용 안내</div>
                <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                  <li>- 현재 충전 수단은 휴대폰과 신용카드만 지원합니다.</li>
                  <li>- 충전한 머니는 작품 구매에 사용할 수 있습니다.</li>
                  <li>- 무료 머니가 먼저 차감되며, 결제 완료 건만 환불할 수 있습니다.</li>
                </ul>
              </div>

              {isAdminUser && isLocalhost ? (
                <div className="rounded-3xl border border-amber-200 bg-amber-50 px-5 py-5">
                  <div className="text-base font-semibold text-amber-900">
                    관리자 로컬 테스트 충전
                  </div>
                  <p className="mt-2 text-sm text-amber-800">
                    로컬 개발 환경에서만 실제 결제 없이 선택 금액을 즉시 충전합니다.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      void handleAdminTestCredit();
                    }}
                    disabled={isChargingMoney}
                    className="mt-4 rounded-2xl border border-amber-300 px-4 py-2 text-sm font-semibold text-amber-900 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    테스트 머니 지급
                  </button>
                </div>
              ) : null}
            </div>

            <div className="border-t border-border px-6 py-5">
              <button
                type="button"
                onClick={() => {
                  void handleChargeMoney();
                }}
                disabled={isChargingMoney}
                className="w-full rounded-[22px] bg-primary px-5 py-4 text-lg font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isChargingMoney
                  ? '처리 중...'
                  : `${selectedChargeAmount.toLocaleString('ko-KR')}원 충전하기`}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {showPasswordChangeModal ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 px-4 py-8">
          <div className="w-full max-w-lg rounded-[28px] border border-border bg-card shadow-[0_28px_90px_rgba(15,23,42,0.35)]">
            <div className="flex items-start justify-between border-b border-border px-6 py-5">
              <div>
                <h2 className="text-2xl font-bold text-foreground">비밀번호 변경</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  변경 후에는 현재 세션이 종료되며 다시 로그인해야 합니다.
                </p>
              </div>
              <button
                type="button"
                onClick={closePasswordChangeModal}
                className="rounded-xl p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="닫기"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 px-6 py-6">
              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">
                  현재 비밀번호
                </label>
                <input
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(event) =>
                    setPasswordForm((current) => ({
                      ...current,
                      currentPassword: event.target.value,
                    }))
                  }
                  className="w-full rounded-2xl border border-border bg-background px-4 py-4 text-base text-foreground outline-none transition-colors focus:border-primary"
                  placeholder="현재 비밀번호를 입력해 주세요"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">
                  새 비밀번호
                </label>
                <input
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={(event) =>
                    setPasswordForm((current) => ({
                      ...current,
                      newPassword: event.target.value,
                    }))
                  }
                  className="w-full rounded-2xl border border-border bg-background px-4 py-4 text-base text-foreground outline-none transition-colors focus:border-primary"
                  placeholder="영문, 숫자, 특수문자를 포함한 8~32자"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">
                  새 비밀번호 확인
                </label>
                <input
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={(event) =>
                    setPasswordForm((current) => ({
                      ...current,
                      confirmPassword: event.target.value,
                    }))
                  }
                  className="w-full rounded-2xl border border-border bg-background px-4 py-4 text-base text-foreground outline-none transition-colors focus:border-primary"
                  placeholder="새 비밀번호를 다시 입력해 주세요"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-border px-6 py-5">
              <button
                type="button"
                onClick={closePasswordChangeModal}
                className="rounded-xl border border-border bg-background px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handlePasswordChange}
                className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                비밀번호 변경
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {showDeleteAccountModal ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 px-4 py-8">
          <div className="w-full max-w-2xl rounded-[28px] border border-border bg-card shadow-[0_28px_90px_rgba(15,23,42,0.35)]">
            <div className="flex items-start justify-between border-b border-border px-6 py-5">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-2xl bg-destructive/10 p-3 text-destructive">
                  <TriangleAlert className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-foreground">계정 삭제 전 확인</h2>
                  <p className="mt-2 text-sm text-muted-foreground">
                    실수로 진행되지 않도록 안내사항과 2차 확인 절차를 먼저 보여줍니다.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDeleteAccountModal}
                className="rounded-xl p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="닫기"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6 px-6 py-6">
              <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-5">
                <p className="text-base font-semibold text-foreground">
                  {user.name}님의 계정을 삭제하면 아래 내용이 적용됩니다.
                </p>
                <div className="mt-4 space-y-2 text-sm leading-6 text-muted-foreground">
                  <p>• 탈퇴 후에는 현재 계정으로 다시 로그인할 수 없습니다.</p>
                  <p>• 보유 중인 무료머니와 충전머니는 복구 없이 소멸됩니다.</p>
                  <p>• 작성한 작품, 댓글, 좋아요 기록은 삭제되지 않고 탈퇴한 회원 정보로 비식별화되어 남을 수 있습니다.</p>
                  <p>• 연동된 SNS 계정이 있어도 동일하게 본인 확인 절차가 필요합니다.</p>
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-muted/30 p-5">
                <h3 className="text-base font-semibold text-foreground">현재 계정 요약</h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-border bg-background px-4 py-3">
                    <div className="text-xs font-medium text-muted-foreground">이메일</div>
                    <div className="mt-1 text-sm font-semibold text-foreground">{user.email}</div>
                  </div>
                  <div className="rounded-xl border border-border bg-background px-4 py-3">
                    <div className="text-xs font-medium text-muted-foreground">연동 상태</div>
                    <div className="mt-1 text-sm font-semibold text-foreground">{connectedSocialLabel}</div>
                  </div>
                  <div className="rounded-xl border border-border bg-background px-4 py-3">
                    <div className="text-xs font-medium text-muted-foreground">보유 머니</div>
                    <div className="mt-1 text-sm font-semibold text-foreground">
                      {formatMoney(user.money?.total ?? 0)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-border bg-background px-4 py-3">
                    <div className="text-xs font-medium text-muted-foreground">닉네임</div>
                    <div className="mt-1 text-sm font-semibold text-foreground">{displayNickName}</div>
                  </div>
                </div>
              </div>

              <label className="flex items-start gap-3 rounded-2xl border border-border bg-background px-4 py-4">
                <input
                  type="checkbox"
                  checked={deleteAgreementChecked}
                  onChange={(event) => setDeleteAgreementChecked(event.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-border accent-destructive"
                />
                <span className="text-sm leading-6 text-foreground">
                  안내사항을 확인했고, 계정 삭제가 복구 불가능한 작업이라는 점을 이해했습니다.
                </span>
              </label>

              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">
                  마지막 확인을 위해 아래 입력창에 <span className="text-destructive">탈퇴</span> 를 입력해 주세요.
                </label>
                <input
                  value={deleteConfirmText}
                  onChange={(event) => setDeleteConfirmText(event.target.value)}
                  className="w-full rounded-2xl border border-border bg-background px-4 py-4 text-base text-foreground outline-none transition-colors focus:border-destructive"
                  placeholder="탈퇴"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border px-6 py-5">
              <button
                type="button"
                onClick={closeDeleteAccountModal}
                className="rounded-xl border border-border bg-background px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleDeleteAccountRequest}
                disabled={!canSubmitDeleteRequest}
                className={`rounded-xl px-5 py-3 text-sm font-semibold transition-colors ${
                  canSubmitDeleteRequest
                    ? 'bg-destructive text-destructive-foreground hover:opacity-90'
                    : 'cursor-not-allowed bg-destructive/30 text-destructive-foreground/80'
                }`}
              >
                계정 삭제 계속
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
