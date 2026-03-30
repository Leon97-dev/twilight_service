'use client';

import { useEffect, useState } from 'react';
import { useNavigate } from '@/src/frontend/lib/router';
import {
  adminCommentApi,
  ApiError,
  type CommentReport,
  userApi,
} from '@/src/frontend/lib/api';

type ReportStatusFilter = 'ALL' | 'PENDING' | 'RESOLVED' | 'REJECTED';

export function AdminCommentModeration() {
  const navigate = useNavigate();
  const [reports, setReports] = useState<CommentReport[]>([]);
  const [status, setStatus] = useState<ReportStatusFilter>('PENDING');
  const [isLoading, setIsLoading] = useState(true);

  const loadReports = async (nextStatus: ReportStatusFilter = status) => {
    try {
      const me = await userApi.getMe();
      if (me.user.role !== 'ADMIN' && me.user.role !== 'SUPER_ADMIN') {
        alert('관리자만 접근할 수 있습니다.');
        navigate('/');
        return;
      }

      const result = await adminCommentApi.listReports(
        nextStatus === 'ALL' ? undefined : nextStatus
      );
      setReports(result.reports);
    } catch (error) {
      if (error instanceof ApiError) {
        alert(error.message);
      } else {
        alert('댓글 신고 목록을 불러오지 못했습니다.');
      }
      navigate('/');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadReports(status);
  }, [status]);

  const handleResolveReport = async (
    reportId: number,
    nextStatus: 'RESOLVED' | 'REJECTED'
  ) => {
    try {
      await adminCommentApi.resolveReport(reportId, nextStatus);
      await loadReports(status);
    } catch (error) {
      if (error instanceof ApiError) {
        alert(error.message);
        return;
      }
      alert('신고 처리 상태 변경에 실패했습니다.');
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!window.confirm('해당 댓글을 관리자 삭제할까요?')) {
      return;
    }

    try {
      await adminCommentApi.deleteComment(commentId);
      await loadReports(status);
    } catch (error) {
      if (error instanceof ApiError) {
        alert(error.message);
        return;
      }
      alert('관리자 삭제에 실패했습니다.');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">댓글 신고 관리</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            신고된 댓글을 검토하고 상태 변경 또는 관리자 삭제를 처리합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/profile')}
          className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
        >
          프로필로 돌아가기
        </button>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {(['ALL', 'PENDING', 'RESOLVED', 'REJECTED'] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setStatus(value)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              status === value
                ? 'bg-primary text-primary-foreground'
                : 'border border-border bg-card text-foreground hover:bg-muted'
            }`}
          >
            {value === 'ALL'
              ? '전체'
              : value === 'PENDING'
              ? '대기'
              : value === 'RESOLVED'
              ? '처리 완료'
              : '반려'}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="rounded-2xl border border-border bg-card px-6 py-10 text-center text-muted-foreground">
          신고 목록을 불러오는 중입니다.
        </div>
      ) : reports.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card px-6 py-10 text-center text-muted-foreground">
          조건에 맞는 신고가 없습니다.
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((report) => (
            <div
              key={report.id}
              className="rounded-2xl border border-border bg-card p-6 shadow-sm"
            >
              <div className="mb-4 flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-primary">
                    신고 #{report.id}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {new Date(report.createdAt).toLocaleString('ko-KR')} · 상태:{' '}
                    {report.status}
                  </div>
                </div>
                <div className="text-right text-sm text-muted-foreground">
                  신고자: {report.reporter.name}
                </div>
              </div>

              <div className="mb-4 rounded-xl border border-border bg-muted/30 p-4">
                <div className="mb-2 text-sm font-semibold text-foreground">
                  신고 사유
                </div>
                <div className="text-sm leading-6 text-muted-foreground">
                  {report.reason}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-background p-4">
                <div className="mb-2 text-sm font-semibold text-foreground">
                  대상 댓글
                </div>
                <div className="mb-2 text-xs text-muted-foreground">
                  작성자: {report.comment.author.name}
                  {report.comment.chapter
                    ? ` · ${report.comment.chapter.number}화 ${report.comment.chapter.title}`
                    : ''}
                </div>
                <div className="text-sm leading-7 text-foreground">
                  {report.comment.content}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => handleResolveReport(report.id, 'REJECTED')}
                  className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
                >
                  반려
                </button>
                <button
                  type="button"
                  onClick={() => handleResolveReport(report.id, 'RESOLVED')}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  처리 완료
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteComment(report.comment.id)}
                  className="rounded-lg bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground transition-colors hover:bg-destructive/90"
                >
                  관리자 삭제
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
