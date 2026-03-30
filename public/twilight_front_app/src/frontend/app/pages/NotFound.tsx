'use client';

import { Link } from '@/src/frontend/lib/router';
import { Home, Search } from 'lucide-react';

export function NotFound() {
  return (
    <div className="min-h-[calc(100vh-200px)] flex items-center justify-center px-4">
      <div className="text-center">
        <h1 className="text-9xl font-bold text-blue-400 mb-4">404</h1>
        <h2 className="text-3xl font-bold text-white mb-4">페이지를 찾을 수 없습니다</h2>
        <p className="text-gray-400 mb-8">
          요청하신 페이지가 존재하지 않거나 삭제되었습니다.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Link
            to="/"
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors"
          >
            <Home className="w-5 h-5" />
            홈으로
          </Link>
          <Link
            to="/novels"
            className="flex items-center gap-2 px-6 py-3 bg-[#1a1a2e] hover:bg-[#16213e] text-white font-semibold rounded-lg transition-colors"
          >
            <Search className="w-5 h-5" />
            작품 찾기
          </Link>
        </div>
      </div>
    </div>
  );
}
