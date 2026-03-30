import type { Request, Response } from 'express';
import prisma from '../../config/prisma.js';

// =================================
// ⭐️ 헬스 체크 관련 컨트롤러
// =================================
// 1) 서버 연결 확인
export const checkHealth = async (
  _req: Request,
  res: Response
): Promise<void> => {
  // 1-1) 서버 상태 응답
  res.status(200).json({
    success: true,
    message: '서버 연결 성공',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
};

// 2) DB 연결 확인
export const checkDatabase = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    // 2-1) 간단한 쿼리를 실행하여 DB 연결 확인
    await prisma.$queryRaw`SELECT 1`;

    // 2-2) DB 연결 성공 응답
    res.status(200).json({
      success: true,
      message: 'DB 연결 성공',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    // 2-3) DB 연결 실패 시 오류 응답
    const message =
      error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다';

    // 2-4) DB 연결 실패 응답
    res.status(500).json({
      success: false,
      message: 'DB 연결 실패',
      error: message,
    });
  }
};
