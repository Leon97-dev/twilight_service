import { Router } from 'express';
import * as healthController from './health.controller.js';
import asyncHandler from '../../middleware/async-handler.js';

const router = Router();

// =================================
// ⭐️ 헬스 체크 관련 라우터
// =================================
// 1) 서버 상태 확인
router.get('/', asyncHandler(healthController.checkHealth));

// 2) 데이터베이스 연결 확인
router.get('/db', asyncHandler(healthController.checkDatabase));

export default router;
