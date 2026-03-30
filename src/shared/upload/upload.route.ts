import { Router } from 'express';
import { uploadController } from './upload.controller.js';
import { imageUpload } from '../../config/multer.js';
import asyncHandler from '../../middleware/async-handler.js';

const router = Router();

// =================================
// ⭐️ 업로드 관련 라우터
// =================================
// 1) 이미지 업로드
router.post(
  '/',
  imageUpload.single('image'),
  asyncHandler(uploadController.upload)
);

export default router;
