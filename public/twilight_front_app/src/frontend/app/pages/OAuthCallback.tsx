'use client';

import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from '@/src/frontend/lib/router';
import { ApiError, userApi } from '@/src/frontend/lib/api';

export function OAuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [message, setMessage] = useState('소셜 로그인 처리 중...');

  useEffect(() => {
    const run = async () => {
      const status = searchParams.get('status');
      const redirectTo = searchParams.get('redirectTo') || '/';
      const mode = searchParams.get('mode');
      const callbackMessage = searchParams.get('message');

      if (status !== 'success') {
        alert(callbackMessage || '소셜 인증 처리에 실패했습니다.');
        navigate('/login');
        return;
      }

      try {
        const result = await userApi.getMe();
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('user', JSON.stringify(result.user));
        alert(
          callbackMessage ||
            (mode === 'link'
              ? 'SNS 연동이 완료되었습니다.'
              : '소셜 로그인에 성공했습니다.')
        );
        navigate(redirectTo);
      } catch (error) {
        if (error instanceof ApiError) {
          alert(`소셜 인증 후 사용자 정보를 불러오지 못했습니다: ${error.message}`);
        } else {
          alert('소셜 인증 처리 중 오류가 발생했습니다.');
        }
        navigate('/login');
      }
    };

    void run();
  }, [navigate, searchParams]);

  return (
    <div className="flex min-h-[calc(100vh-200px)] items-center justify-center px-4 py-12">
      <p className="text-muted-foreground">{message}</p>
    </div>
  );
}
