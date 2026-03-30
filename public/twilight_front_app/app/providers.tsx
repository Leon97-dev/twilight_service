'use client';

import type { ReactNode } from 'react';
import { ThemeProvider } from '@/src/frontend/app/context/ThemeContext';

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return <ThemeProvider>{children}</ThemeProvider>;
}
