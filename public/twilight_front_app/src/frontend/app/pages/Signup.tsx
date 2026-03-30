'use client';

import { useMemo, useState } from 'react';
import { Link, useNavigate } from '@/src/frontend/lib/router';
import {
  BookOpen,
  CalendarDays,
  Check,
  CircleAlert,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Ticket,
  User,
} from 'lucide-react';
import { ApiError, authApi, buildOAuthStartUrl } from '@/src/frontend/lib/api';

type Gender = 'NONE' | 'MALE' | 'FEMALE';

type SignupForm = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  birthDate: string;
  gender: Gender;
  referralCode: string;
  privacyConsent: boolean;
  marketingConsent: boolean;
};

const initialForm: SignupForm = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  birthDate: '',
  gender: 'NONE',
  referralCode: '',
  privacyConsent: false,
  marketingConsent: false,
};

const fieldBaseClassName =
  'w-full rounded-2xl border border-[#d7dcef] bg-white/90 px-4 py-4 text-[17px] text-slate-900 placeholder:text-slate-500 outline-none transition-all duration-200 dark:border-[#2f4e70] dark:bg-[#13243a]/92 dark:text-[#eef8ff] dark:placeholder:text-[#78e3fd]/80';

const passwordGuide =
  '영문, 숫자, 특수문자 3가지가 포함된 조합으로 만들어주세요.';

const getPasswordChecks = (value: string) => ({
  hasLetter: /[A-Za-z]/.test(value),
  hasNumber: /[0-9]/.test(value),
  hasSpecial: /[^A-Za-z0-9]/.test(value),
  hasValidLength: value.length >= 8 && value.length <= 32,
});

const getNameValidationMessage = (value: string) => {
  const trimmed = value.trim();

  if (!trimmed) return null;

  if (/[ㄱ-ㅎㅏ-ㅣ]/.test(trimmed)) {
    return '이름을 정확하게 입력해 주세요.';
  }

  if (/\s/.test(trimmed) || /[0-9]/.test(trimmed) || /[^A-Za-z가-힣]/.test(trimmed)) {
    return '숫자, 특수문자, 띄어쓰기 제외하고 2~20자 사이로 작성하세요.';
  }

  if (trimmed.length < 2 || trimmed.length > 20) {
    return '숫자, 특수문자, 띄어쓰기 제외하고 2~20자 사이로 작성하세요.';
  }

  return null;
};

const getEmailValidationMessage = (value: string) => {
  const trimmed = value.trim();

  if (!trimmed) return null;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return '유효하지 않은 이메일 형식입니다.';
  }

  return null;
};

const isBirthDateValid = (value: string) => /^\d{8}$/.test(value);

const getBirthDateValidationMessage = (value: string) => {
  if (!value) return null;
  if (!isBirthDateValid(value)) {
    return '생년월일(8자리)을 입력해 주세요';
  }

  return null;
};

const getReferralCodeValidationMessage = (value: string) => {
  if (!value) return null;
  if (value.length !== 5) {
    return '추천인 코드 5자리를 입력해 주세요.';
  }

  return null;
};

const isPasswordValid = (value: string) => {
  const checks = getPasswordChecks(value);
  return (
    checks.hasLetter &&
    checks.hasNumber &&
    checks.hasSpecial &&
    checks.hasValidLength
  );
};

export function Signup() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<SignupForm>(initialForm);
  const [submitError, setSubmitError] = useState('');
  const [showWelcomeEvent, setShowWelcomeEvent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const nameFieldError = getNameValidationMessage(formData.name);
  const emailFieldError = getEmailValidationMessage(formData.email);
  const birthDateFieldError = getBirthDateValidationMessage(formData.birthDate);
  const referralCodeFieldError = getReferralCodeValidationMessage(formData.referralCode);
  const nameFieldSuccess = Boolean(formData.name.trim()) && !nameFieldError;
  const emailFieldSuccess = Boolean(formData.email.trim()) && !emailFieldError;
  const birthDateFieldSuccess = Boolean(formData.birthDate) && !birthDateFieldError;
  const referralCodeFieldSuccess =
    Boolean(formData.referralCode) && !referralCodeFieldError;
  const passwordChecks = getPasswordChecks(formData.password);
  const passwordFieldSuccess = isPasswordValid(formData.password);
  const confirmPasswordFieldSuccess =
    Boolean(formData.confirmPassword) &&
    formData.password === formData.confirmPassword &&
    passwordFieldSuccess;
  const isFormSubmittable =
    nameFieldSuccess &&
    emailFieldSuccess &&
    birthDateFieldSuccess &&
    passwordFieldSuccess &&
    confirmPasswordFieldSuccess &&
    !referralCodeFieldError &&
    formData.privacyConsent;

  const validation = useMemo(() => {
    if (!formData.name.trim()) {
      return { field: 'name', message: '이름을 입력해 주세요.' };
    }

    if (nameFieldError) {
      return { field: 'name', message: nameFieldError };
    }

    if (!formData.email.trim()) {
      return { field: 'email', message: '이메일을 입력해 주세요.' };
    }

    if (emailFieldError) {
      return { field: 'email', message: emailFieldError };
    }

    if (!formData.birthDate) {
      return { field: 'birthDate', message: '생년월일(8자리)을 입력해 주세요.' };
    }

    if (birthDateFieldError) {
      return { field: 'birthDate', message: '생년월일(8자리)을 입력해 주세요.' };
    }

    if (!formData.password) {
      return { field: 'password', message: '비밀번호를 입력해 주세요.' };
    }

    if (!passwordFieldSuccess) {
      return { field: 'password', message: passwordGuide };
    }

    if (formData.password !== formData.confirmPassword) {
      return { field: 'confirmPassword', message: '비밀번호가 일치하지 않습니다.' };
    }

    if (referralCodeFieldError) {
      return { field: 'referralCode', message: referralCodeFieldError };
    }

    if (!formData.privacyConsent) {
      return {
        field: 'privacyConsent',
        message: '개인정보 수집 및 이용 동의는 필수입니다.',
      };
    }

    return { field: '', message: '' };
  }, [
    formData,
    nameFieldError,
    emailFieldError,
    birthDateFieldError,
    referralCodeFieldError,
    passwordFieldSuccess,
  ]);

  const updateField = <K extends keyof SignupForm>(key: K, value: SignupForm[K]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    setSubmitError('');
  };

  const handleBirthDateChange = (value: string) => {
    updateField('birthDate', value.replace(/\D/g, '').slice(0, 8));
  };

  const handleReferralCodeChange = (value: string) => {
    updateField('referralCode', value.replace(/\s/g, '').slice(0, 5));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (validation.message) {
      setSubmitError(validation.message);
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');
    try {
      const result = await authApi.signup({
        email: formData.email.trim(),
        password: formData.password,
        name: formData.name.trim(),
        birthDate: formData.birthDate,
        gender: formData.gender,
        ...(formData.referralCode
          ? { referralCode: formData.referralCode.trim().toUpperCase() }
          : {}),
        marketingConsent: formData.marketingConsent,
        privacyConsent: formData.privacyConsent,
      });

      localStorage.setItem(
        'signupDraft',
        JSON.stringify({
          name: formData.name,
          email: formData.email,
          birthDate: formData.birthDate,
          gender: formData.gender,
          referralCode: formData.referralCode || null,
          privacyConsent: formData.privacyConsent,
          marketingConsent: formData.marketingConsent,
          emailPreview: result.emailPreview ?? null,
        })
      );
      setShowWelcomeEvent(true);
    } catch (error) {
      if (error instanceof ApiError) {
        setSubmitError(error.message);
      } else {
        setSubmitError('회원가입 처리 중 오류가 발생했습니다.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSocialSignup = (provider: 'google' | 'naver' | 'kakao') => {
    window.location.href = buildOAuthStartUrl(provider, 'login', '/');
  };

  const isFieldSuccessful = (field: keyof SignupForm | 'confirmPassword') => {
    if (field === 'name') return nameFieldSuccess;
    if (field === 'email') return emailFieldSuccess;
    if (field === 'birthDate') return birthDateFieldSuccess;
    if (field === 'referralCode') return referralCodeFieldSuccess;
    if (field === 'password') return passwordFieldSuccess;
    if (field === 'confirmPassword') return confirmPasswordFieldSuccess;
    return false;
  };

  const renderInputClassName = (field: string) =>
    `${fieldBaseClassName} ${
      (field === 'name' && nameFieldError) ||
      (field === 'email' && emailFieldError) ||
      (field === 'birthDate' && birthDateFieldError) ||
      (field === 'referralCode' && referralCodeFieldError) ||
      (submitError && validation.field === field)
        ? 'border-[#ff4466] shadow-[0_0_0_1px_rgba(255,68,102,0.35)]'
        : isFieldSuccessful(field as keyof SignupForm | 'confirmPassword')
        ? 'border-[#16a34a] shadow-[0_0_0_1px_rgba(22,163,74,0.28)]'
        : 'focus:border-[#8b68f1] focus:shadow-[0_0_0_1px_rgba(139,104,241,0.2)] dark:focus:border-[#78e3fd] dark:focus:shadow-[0_0_0_1px_rgba(120,227,253,0.35)]'
    }`;

  return (
    <div className="relative overflow-hidden px-4 py-10 md:px-6">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,#f7f7fb_0%,#eceef6_45%,#e3e7f0_100%)] dark:bg-[radial-gradient(circle_at_top,#142956_0%,#08101d_42%,#040914_100%)]" />
      <div className="absolute inset-x-0 top-0 -z-10 h-56 bg-[radial-gradient(circle_at_top,rgba(139,104,241,0.18),transparent_65%)] dark:bg-[radial-gradient(circle_at_top,rgba(125,83,222,0.38),transparent_65%)]" />

      <div className="mx-auto max-w-3xl">
        <div className="overflow-hidden rounded-[32px] border border-[#d6d9e8] bg-white/88 shadow-[0_28px_80px_rgba(68,78,104,0.18)] backdrop-blur-xl dark:border-[#234364] dark:bg-[#071224]/88 dark:shadow-[0_30px_90px_rgba(0,0,0,0.45)]">
          <div className="border-b border-[#e1e4f0] bg-[linear-gradient(180deg,rgba(250,251,255,0.98),rgba(242,245,252,0.95))] px-6 py-10 text-center dark:border-[#17314f] dark:bg-[linear-gradient(180deg,rgba(11,22,42,0.98),rgba(8,18,36,0.92))] md:px-10">
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl border border-[#8b68f1]/35 bg-[linear-gradient(180deg,rgba(139,104,241,0.08),rgba(120,227,253,0.04))] shadow-[0_10px_30px_rgba(139,104,241,0.12)] dark:border-[#6f49df]/50 dark:bg-[linear-gradient(180deg,rgba(111,73,223,0.16),rgba(52,246,242,0.08))] dark:shadow-[0_0_40px_rgba(125,83,222,0.22)]">
              <BookOpen className="h-10 w-10 text-[#7d53de]" />
            </div>
            <h1 className="text-4xl font-semibold tracking-tight text-slate-950 dark:text-[#eef8ff]">
              회원가입
            </h1>
            <p className="mt-3 text-lg text-[#4d92d4] dark:text-[#78e3fd]">
              신규가입 회원 전원에게 3,000머니 증정 (유효기간 있음)
            </p>
          </div>

          <div className="px-6 py-8 md:px-10 md:py-10">
            <div className="mb-8 space-y-3">
              <button
                type="button"
                onClick={() => handleSocialSignup('google')}
                className="flex w-full items-center justify-center gap-3 rounded-2xl border border-[#d2d9e8] bg-white px-4 py-4 text-lg font-semibold text-[#243041] shadow-[0_10px_24px_rgba(148,163,184,0.12)] transition-transform duration-200 hover:-translate-y-0.5 dark:border-transparent dark:shadow-none"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                구글로 시작하기
              </button>

              <button
                type="button"
                onClick={() => handleSocialSignup('naver')}
                className="flex w-full items-center justify-center gap-3 rounded-2xl bg-[#03c75a] px-4 py-4 text-lg font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="white">
                  <path d="M16.273 12.845L7.376 0H0v24h7.726V11.156L16.624 24H24V0h-7.727v12.845z" />
                </svg>
                네이버로 시작하기
              </button>

              <button
                type="button"
                onClick={() => handleSocialSignup('kakao')}
                className="flex w-full items-center justify-center gap-3 rounded-2xl bg-[#fee500] px-4 py-4 text-lg font-semibold text-black transition-transform duration-200 hover:-translate-y-0.5"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="#000000">
                  <path d="M12 3c5.799 0 10.5 3.664 10.5 8.185 0 4.52-4.701 8.184-10.5 8.184a13.5 13.5 0 0 1-1.727-.11l-4.408 2.883c-.501.265-.678.236-.472-.413l.892-3.678c-2.88-1.46-4.785-3.99-4.785-6.866C1.5 6.665 6.201 3 12 3z" />
                </svg>
                카카오로 시작하기
              </button>
            </div>

            <div className="mb-8 flex items-center gap-4 text-sm text-[#4d92d4] dark:text-[#78e3fd]">
              <div className="h-px flex-1 bg-[#d9e2f0] dark:bg-[#17314f]" />
              <span>또는 회원 가입</span>
              <div className="h-px flex-1 bg-[#d9e2f0] dark:bg-[#17314f]" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid gap-5 md:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-800 dark:text-[#eef8ff]">
                    이름
                  </span>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#7d53de] dark:text-[#78e3fd]" />
                    <input
                      value={formData.name}
                      onChange={(e) => updateField('name', e.target.value)}
                      className={`${renderInputClassName('name')} pr-12 pl-12`}
                      placeholder="이름을 입력하세요"
                    />
                    {nameFieldError ? (
                      <CircleAlert className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#ff4466]" />
                    ) : nameFieldSuccess ? (
                      <Check className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#16a34a]" />
                    ) : null}
                  </div>
                  {nameFieldError ? (
                    <p className="mt-2 text-sm text-[#ff4466]">{nameFieldError}</p>
                  ) : null}
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-800 dark:text-[#eef8ff]">
                    이메일
                  </span>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#7d53de] dark:text-[#78e3fd]" />
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      className={`${renderInputClassName('email')} pr-12 pl-12`}
                      placeholder="이메일을 입력하세요"
                    />
                    {emailFieldError ? (
                      <CircleAlert className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#ff4466]" />
                    ) : emailFieldSuccess ? (
                      <Check className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#16a34a]" />
                    ) : null}
                  </div>
                  {emailFieldError ? (
                    <p className="mt-2 text-sm text-[#ff4466]">{emailFieldError}</p>
                  ) : null}
                </label>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-800 dark:text-[#eef8ff]">
                    생년월일
                  </span>
                  <div className="relative">
                    <CalendarDays className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#7d53de] dark:text-[#78e3fd]" />
                    <input
                      inputMode="numeric"
                      value={formData.birthDate}
                      onChange={(e) => handleBirthDateChange(e.target.value)}
                      className={`${renderInputClassName('birthDate')} pr-12 pl-12`}
                      placeholder={birthDateFieldError ? '' : '숫자 8자리만 입력됩니다.'}
                    />
                    {birthDateFieldError ? (
                      <CircleAlert className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#ff4466]" />
                    ) : birthDateFieldSuccess ? (
                      <Check className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#16a34a]" />
                    ) : null}
                  </div>
                  {birthDateFieldError ? (
                    <p className="mt-2 text-sm text-[#ff4466]">{birthDateFieldError}</p>
                  ) : null}
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-800 dark:text-[#eef8ff]">
                    추천인 코드 (선택)
                  </span>
                  <div className="relative">
                    <Ticket className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#7d53de] dark:text-[#78e3fd]" />
                    <input
                      value={formData.referralCode}
                      onChange={(e) => handleReferralCodeChange(e.target.value)}
                      className={`${renderInputClassName('referralCode')} pr-12 pl-12 uppercase`}
                      placeholder={referralCodeFieldError ? '' : '5자리까지만 입력됩니다.'}
                    />
                    {referralCodeFieldError ? (
                      <CircleAlert className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#ff4466]" />
                    ) : referralCodeFieldSuccess ? (
                      <Check className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#16a34a]" />
                    ) : null}
                  </div>
                  {referralCodeFieldError ? (
                    <p className="mt-2 text-sm text-[#ff4466]">{referralCodeFieldError}</p>
                  ) : null}
                </label>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-800 dark:text-[#eef8ff]">
                    비밀번호
                  </span>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#7d53de] dark:text-[#78e3fd]" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={(e) => updateField('password', e.target.value)}
                      className={`${renderInputClassName('password')} pr-24 pl-12`}
                      placeholder="(필수) 비밀번호를 입력해 주세요."
                    />
                    {passwordFieldSuccess ? (
                      <Check className="pointer-events-none absolute right-14 top-1/2 h-5 w-5 -translate-y-1/2 text-[#16a34a]" />
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition-colors hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-200"
                      aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
                    {[
                      {
                        label: '영문',
                        passed: passwordChecks.hasLetter,
                      },
                      {
                        label: '숫자',
                        passed: passwordChecks.hasNumber,
                      },
                      {
                        label: '특수문자',
                        passed: passwordChecks.hasSpecial,
                      },
                      {
                        label: '8 ~ 32자',
                        passed: passwordChecks.hasValidLength,
                      },
                    ].map((item) => (
                      <span
                        key={item.label}
                        className={`inline-flex items-center gap-1.5 ${
                          item.passed
                            ? 'text-[#16a34a]'
                            : 'text-[#ef4444]'
                        }`}
                      >
                        <Check className="h-4 w-4" />
                        {item.label}
                      </span>
                    ))}
                  </div>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-800 dark:text-[#eef8ff]">
                    비밀번호 확인
                  </span>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#7d53de] dark:text-[#78e3fd]" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={formData.confirmPassword}
                      onChange={(e) =>
                        updateField('confirmPassword', e.target.value)
                      }
                      className={`${renderInputClassName('confirmPassword')} pr-24 pl-12`}
                      placeholder="비밀번호를 다시 입력하세요"
                    />
                    {confirmPasswordFieldSuccess ? (
                      <Check className="pointer-events-none absolute right-14 top-1/2 h-5 w-5 -translate-y-1/2 text-[#16a34a]" />
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition-colors hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-200"
                      aria-label={
                        showConfirmPassword
                          ? '비밀번호 확인 숨기기'
                          : '비밀번호 확인 보기'
                      }
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                </label>
              </div>

              <div className="rounded-3xl border border-[#dde3f0] bg-[#f8faff] p-5 dark:border-[#17314f] dark:bg-[#0b1830]/90">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-800 dark:text-[#eef8ff]">성별</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    { label: '선택 안 함', value: 'NONE' as const },
                    { label: '남성', value: 'MALE' as const },
                    { label: '여성', value: 'FEMALE' as const },
                  ].map((option) => {
                    const active = formData.gender === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => updateField('gender', option.value)}
                        className={`rounded-2xl border px-4 py-3 text-sm font-medium transition-all ${
                          active
                            ? 'border-[#8b68f1] bg-[linear-gradient(180deg,rgba(139,104,241,0.16),rgba(125,83,222,0.1))] text-[#22153d] shadow-[0_10px_24px_rgba(139,104,241,0.18)] dark:bg-[linear-gradient(180deg,rgba(125,83,222,0.28),rgba(52,246,242,0.14))] dark:text-white dark:shadow-[0_12px_30px_rgba(125,83,222,0.18)]'
                            : 'border-[#d5dceb] bg-white text-slate-700 hover:border-[#8b68f1] dark:border-[#2a4768] dark:bg-[#13243a]/92 dark:text-[#c9e7ff] dark:hover:border-[#78e3fd]'
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-3xl border border-[#dde3f0] bg-[#f8faff] p-5 dark:border-[#17314f] dark:bg-[#0b1830]/90">
                <label className="flex items-start gap-3 rounded-2xl border border-[#d8dfed] bg-white p-4 dark:border-[#1b3555] dark:bg-[#10203a]">
                  <input
                    type="checkbox"
                    checked={formData.privacyConsent}
                    onChange={(e) =>
                      updateField('privacyConsent', e.target.checked)
                    }
                    className="sr-only"
                  />
                  <span
                    className={`mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md border transition-colors ${
                      formData.privacyConsent
                        ? 'border-[#8b68f1] bg-[#8b68f1] text-white'
                        : 'border-[#c4cde0] bg-white text-transparent dark:border-[#36587f] dark:bg-transparent'
                    }`}
                  >
                    <Check className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-slate-900 dark:text-[#eef8ff]">
                      필수 동의
                    </span>
                    <span className="mt-1 block text-sm text-slate-600 dark:text-[#c9e7ff]">
                      이용약관 및 개인정보 수집 및 이용에 동의합니다.
                    </span>
                  </span>
                </label>

                <label className="mt-3 flex items-start gap-3 rounded-2xl border border-[#d8dfed] bg-white p-4 dark:border-[#1b3555] dark:bg-[#10203a]">
                  <input
                    type="checkbox"
                    checked={formData.marketingConsent}
                    onChange={(e) =>
                      updateField('marketingConsent', e.target.checked)
                    }
                    className="sr-only"
                  />
                  <span
                    className={`mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md border transition-colors ${
                      formData.marketingConsent
                        ? 'border-[#34dfe0] bg-[#34dfe0] text-[#10203a]'
                        : 'border-[#c4cde0] bg-white text-transparent dark:border-[#36587f] dark:bg-transparent'
                    }`}
                  >
                    <Check className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-slate-900 dark:text-[#eef8ff]">
                      선택 동의
                    </span>
                    <span className="mt-1 block text-sm text-slate-600 dark:text-[#c9e7ff]">
                      이벤트, 혜택, 업데이트 소식을 이메일로 받아보겠습니다.
                    </span>
                  </span>
                </label>
              </div>

              {submitError ? (
                <div className="rounded-2xl border border-[#ff4466]/50 bg-[#2a1220] px-4 py-3 text-sm text-[#ffb6c2]">
                  {submitError}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={!isFormSubmittable || isSubmitting}
                className={`flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-4 text-lg font-semibold text-white transition-all duration-200 ${
                  isFormSubmittable && !isSubmitting
                    ? 'bg-[linear-gradient(90deg,#6f49df,#8b68f1)] shadow-[0_16px_40px_rgba(111,73,223,0.36)] hover:-translate-y-0.5 hover:shadow-[0_22px_48px_rgba(111,73,223,0.42)]'
                    : 'cursor-not-allowed bg-[linear-gradient(90deg,#9ebcf0,#77a8ef)] opacity-70 shadow-none'
                }`}
              >
                <Check className="h-5 w-5" />
                {isSubmitting ? '처리 중...' : '회원가입'}
              </button>
            </form>

              <div className="mt-8 text-center text-base text-slate-600 dark:text-[#78e3fd]">
                이미 계정이 있으신가요?{' '}
                <Link to="/login" className="font-semibold text-[#8b68f1]">
                  로그인
              </Link>
            </div>
          </div>
        </div>
      </div>

      {showWelcomeEvent ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 px-4">
          <div className="w-full max-w-xl rounded-3xl border border-[#dbe2f2] bg-white p-8 shadow-[0_26px_80px_rgba(15,23,42,0.3)] dark:border-[#1f3f64] dark:bg-[#0b1830]">
            <h2 className="text-center text-4xl font-semibold text-slate-950 dark:text-white">
              이메일 인증이 필요합니다.
            </h2>

            <div className="mt-8 rounded-2xl border border-[#d9e2f0] bg-[#f8fbff] px-6 py-8 text-center dark:border-[#204165] dark:bg-[#102543]">
              <p className="text-3xl font-semibold text-[#2f80e0] dark:text-[#78e3fd]">
                회원가입이 완료되었습니다. 메일함에서 인증 링크를 확인해 주세요.
              </p>
              <p className="mt-4 text-base text-slate-600 dark:text-slate-200">
                메일이 오지 않았다면 인증 메일 재발송 화면으로 이동할 수 있습니다.
              </p>

              <button
                type="button"
                onClick={() => navigate('/signup/verify')}
                className="mt-8 w-full rounded-xl bg-[#2f80e0] px-4 py-4 text-xl font-semibold text-white transition-colors hover:bg-[#2a73ca]"
              >
                이메일 인증 안내 보기
              </button>

              <button
                type="button"
                onClick={() => navigate('/login')}
                className="mt-4 text-sm font-medium text-slate-500 hover:text-slate-700 dark:text-slate-300 dark:hover:text-slate-100"
              >
                나중에 하기
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
