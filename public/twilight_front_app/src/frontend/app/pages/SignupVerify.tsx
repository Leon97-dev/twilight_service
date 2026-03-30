'use client';

import { useEffect, useMemo, useState } from 'react';
import { MailCheck, RefreshCw, ArrowRight, CircleAlert } from 'lucide-react';
import { authApi, ApiError } from '@/src/frontend/lib/api';
import { Link, useNavigate, useSearchParams } from '@/src/frontend/lib/router';

type StoredSignupDraft = {
  email?: string | null;
  name?: string | null;
  emailPreview?: {
    to: string;
    subject: string;
    html: string;
    text: string;
  } | null;
};

const extractVerifyUrl = (preview?: { html: string; text: string } | null) => {
  if (!preview) {
    return null;
  }

  const hrefMatch = preview.html.match(/href="([^"]+)"/i);
  if (hrefMatch?.[1]) {
    return hrefMatch[1];
  }

  const textMatch = preview.text.match(/https?:\/\/\S+/i);
  return textMatch?.[0] ?? null;
};

export function SignupVerify() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryEmail = searchParams.get('email')?.trim() ?? '';

  const [email, setEmail] = useState(queryEmail);
  const [name, setName] = useState('');
  const [preview, setPreview] = useState<StoredSignupDraft['emailPreview']>(null);
  const [message, setMessage] = useState('');
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    const raw = window.localStorage.getItem('signupDraft');
    if (!raw) {
      return;
    }

    try {
      const parsed = JSON.parse(raw) as StoredSignupDraft;
      if (!queryEmail && parsed.email) {
        setEmail(parsed.email);
      }
      if (parsed.name) {
        setName(parsed.name);
      }
      if (parsed.emailPreview) {
        setPreview(parsed.emailPreview);
      }
    } catch {
      // ignore broken local storage
    }
  }, [queryEmail]);

  const verifyUrl = useMemo(() => extractVerifyUrl(preview ?? null), [preview]);

  const handleResend = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setMessage('재발송할 이메일 주소를 먼저 확인해 주세요.');
      return;
    }

    setIsResending(true);
    setMessage('');

    try {
      const result = await authApi.resendVerificationEmail(trimmedEmail);
      setMessage(result.message);
      setPreview(result.emailPreview ?? null);
    } catch (error) {
      if (error instanceof ApiError) {
        setMessage(error.message);
      } else {
        setMessage('인증 메일 재발송 중 오류가 발생했습니다.');
      }
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="rounded-3xl border border-[#d6dcef] bg-white p-8 shadow-[0_24px_70px_rgba(15,23,42,0.12)] dark:border-[#1f3f64] dark:bg-[#0b1830] dark:shadow-[0_24px_70px_rgba(0,0,0,0.35)]">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eef5ff] text-[#2f80e0] dark:bg-[#102543] dark:text-[#78e3fd]">
            <MailCheck className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-3xl font-semibold text-slate-950 dark:text-white">
              이메일 인증 안내
            </h1>
            <p className="mt-2 text-base text-slate-600 dark:text-slate-200">
              회원가입 후 로그인하려면 먼저 이메일 인증을 완료해야 합니다.
            </p>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-[#dbe2f2] bg-[#f6f8fc] p-6 dark:border-[#204165] dark:bg-[#102543]">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-300">인증 대상 이메일</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">
            {email || '이메일 정보가 없습니다.'}
          </p>
          {name ? (
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-200">
              {name}님 앞으로 발송된 인증 메일을 확인해 주세요.
            </p>
          ) : null}
        </div>

        <div className="mt-6 rounded-2xl border border-[#dbe2f2] bg-[#f8fbff] p-6 dark:border-[#204165] dark:bg-[#102543]">
          <p className="text-lg font-semibold text-slate-900 dark:text-white">
            진행 방법
          </p>
          <div className="mt-4 space-y-3 text-sm leading-7 text-slate-600 dark:text-slate-200">
            <p>1. 메일함에서 Twilight 인증 메일을 엽니다.</p>
            <p>2. 메일 안의 인증 링크를 누릅니다.</p>
            <p>3. 인증이 끝나면 다시 로그인합니다.</p>
          </div>

          {verifyUrl ? (
            <a
              href={verifyUrl}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#2f80e0] px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-[#2a73ca]"
            >
              인증 링크 열기
              <ArrowRight className="h-4 w-4" />
            </a>
          ) : (
            <p className="mt-6 text-sm text-slate-500 dark:text-slate-300">
              실제 SMTP가 연결된 환경에서는 메일함에서 인증 링크를 열어야 합니다.
            </p>
          )}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleResend}
            disabled={isResending}
            className="inline-flex items-center gap-2 rounded-xl border border-[#cfd8eb] bg-white px-5 py-3 text-base font-semibold text-slate-900 transition-colors hover:bg-[#f6f8fc] disabled:cursor-not-allowed disabled:opacity-70 dark:border-[#204165] dark:bg-[#102543] dark:text-white dark:hover:bg-[#143055]"
          >
            <RefreshCw className={`h-4 w-4 ${isResending ? 'animate-spin' : ''}`} />
            {isResending ? '재발송 중...' : '인증 메일 재발송'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2f80e0] px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-[#2a73ca]"
          >
            로그인으로 이동
          </button>
        </div>

        {message ? (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#dbe2f2] bg-[#f6f8fc] px-4 py-4 text-sm text-slate-700 dark:border-[#204165] dark:bg-[#102543] dark:text-slate-100">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#2f80e0] dark:text-[#78e3fd]" />
            <span>{message}</span>
          </div>
        ) : null}

        <div className="mt-8 text-sm text-slate-500 dark:text-slate-300">
          메일이 보이지 않으면 스팸함도 함께 확인해 주세요.
          {' '}
          <Link to="/login" className="font-semibold text-[#8b68f1]">
            로그인 페이지로 돌아가기
          </Link>
        </div>
      </div>
    </div>
  );
}
