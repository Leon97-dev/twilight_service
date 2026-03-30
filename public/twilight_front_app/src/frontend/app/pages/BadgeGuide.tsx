'use client';

import { rankRequirements } from '../data/mockData';
import { useNavigate } from '@/src/frontend/lib/router';

export function BadgeGuide() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="rounded-2xl border border-border bg-card p-6 shadow-lg">
        <h1 className="text-2xl font-bold text-foreground">독자 등급 안내</h1>
        <p className="mt-2 text-muted-foreground">
          읽은 작품 수와 방문 횟수 조건을 모두 만족하면 등급이 올라갑니다.
        </p>

        <div className="mt-6 overflow-hidden rounded-xl border border-border">
          <table className="w-full text-left">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-sm font-semibold text-foreground">등급</th>
                <th className="px-4 py-3 text-sm font-semibold text-foreground">읽은 작품</th>
                <th className="px-4 py-3 text-sm font-semibold text-foreground">방문 횟수</th>
              </tr>
            </thead>
            <tbody>
              {rankRequirements.map((rank) => (
                <tr key={rank.level} className="border-t border-border">
                  <td className="px-4 py-3 text-foreground">
                    <span className="mr-2">{rank.icon}</span>
                    {rank.title}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{rank.readCount}</td>
                  <td className="px-4 py-3 text-muted-foreground">{rank.visitCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button
          type="button"
          onClick={() => navigate('/profile')}
          className="mt-6 rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground hover:bg-primary/90"
        >
          내 프로필로 돌아가기
        </button>
      </div>
    </div>
  );
}
