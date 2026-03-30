import { Suspense } from 'react';
import { SignupVerify } from '@/src/frontend/app/pages/SignupVerify';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <SignupVerify />
    </Suspense>
  );
}
