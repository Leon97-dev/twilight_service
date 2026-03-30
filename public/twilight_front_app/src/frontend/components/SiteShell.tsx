'use client';

import type { ReactNode } from 'react';
import { Header } from '@/src/frontend/app/components/Header';

interface SiteShellProps {
  children: ReactNode;
}

export function SiteShell({ children }: SiteShellProps) {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>{children}</main>
      <footer className="mt-20 border-t border-border py-8">
        <div className="mx-auto max-w-7xl px-4">
          <div className="text-center text-sm text-muted-foreground">
            <p>&copy; 2026 웹소설 플랫폼. All rights reserved.</p>
            <p className="mt-2">이 사이트는 데모용입니다.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
