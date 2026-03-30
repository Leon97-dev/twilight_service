'use client';

import { Trophy, Award, Lock } from 'lucide-react';
import { achievements } from '../data/mockData';

export function Achievements() {
  const totalAchievements = achievements.length;
  const unlockedCount = achievements.filter((a) => a.badge?.isUnlocked).length;
  const progressPercentage = Math.round((unlockedCount / totalAchievements) * 100);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <Trophy className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-bold text-foreground">도전과제</h1>
        </div>
        <p className="text-muted-foreground">
          다양한 활동을 통해 배지를 획득하세요!
        </p>
      </div>

      {/* Progress Overview */}
      <div className="bg-card border border-border rounded-2xl p-6 mb-8 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-foreground mb-1">
              {unlockedCount} / {totalAchievements}
            </h2>
            <p className="text-muted-foreground">배지 획득</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-primary mb-1">{progressPercentage}%</div>
            <p className="text-muted-foreground text-sm">완료율</p>
          </div>
        </div>
        <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-primary to-accent transition-all duration-500"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
      </div>

      {/* Achievements Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {achievements.map((achievement) => {
          const isCompleted = achievement.badge?.isUnlocked || false;
          const progressPercent = Math.round(
            (achievement.progress / achievement.maxProgress) * 100
          );

          return (
            <div
              key={achievement.id}
              className={`bg-card border rounded-xl p-6 transition-all ${
                isCompleted
                  ? 'border-primary shadow-lg shadow-primary/20'
                  : 'border-border hover:border-primary/50'
              }`}
            >
              <div className="flex items-start gap-4">
                <div
                  className={`text-4xl p-3 rounded-lg ${
                    isCompleted
                      ? 'bg-primary/20'
                      : 'bg-muted grayscale opacity-50'
                  }`}
                >
                  {achievement.icon}
                </div>
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-2">
                    <h3
                      className={`font-semibold ${
                        isCompleted ? 'text-foreground' : 'text-muted-foreground'
                      }`}
                    >
                      {achievement.name}
                    </h3>
                    {isCompleted ? (
                      <Award className="w-5 h-5 text-primary" />
                    ) : (
                      <Lock className="w-5 h-5 text-muted-foreground" />
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">
                    {achievement.description}
                  </p>

                  {/* Progress Bar */}
                  <div className="mb-2">
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                      <span>진행도</span>
                      <span>
                        {achievement.progress} / {achievement.maxProgress}
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-500 ${
                          isCompleted
                            ? 'bg-primary'
                            : 'bg-muted-foreground'
                        }`}
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>

                  {/* Badge Info */}
                  {isCompleted && achievement.badge?.unlockedAt && (
                    <p className="text-xs text-primary mt-2">
                      🎉 {new Date(achievement.badge.unlockedAt).toLocaleDateString('ko-KR')} 획득
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tips Section */}
      <div className="mt-8 bg-muted/30 border border-border rounded-xl p-6">
        <h3 className="text-foreground font-semibold mb-3 flex items-center gap-2">
          <Award className="w-5 h-5 text-primary" />
          배지 획득 팁
        </h3>
        <ul className="space-y-2 text-muted-foreground text-sm">
          <li className="flex items-start gap-2">
            <span className="text-primary">•</span>
            <span>매일 방문하여 연속 방문 배지를 획득하세요</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary">•</span>
            <span>다양한 장르의 작품을 읽으면서 독서 배지를 모으세요</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary">•</span>
            <span>댓글과 좋아요를 통해 커뮤니티에 참여하세요</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary">•</span>
            <span>직접 작품을 작성하여 작가 입문 배지를 획득하세요</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
