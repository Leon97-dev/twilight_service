import { Suspense } from 'react';
import { OAuthCallback } from '@/src/frontend/app/pages/OAuthCallback';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <OAuthCallback />
    </Suspense>
  );
}
