import multer, { type FileFilterCallback } from 'multer';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';
import type { Request } from 'express';

// 1) 파일 크기 제한
const limits = { fileSize: 5 * 1024 * 1024 };

// 2) 업로드 절대 경로
const uploadDir = path.join(process.cwd(), 'public', 'uploads');

// 3) 업로드 폴더 생성 (없으면 자동 생성)
fs.mkdirSync(uploadDir, { recursive: true });

// 4) 파일 저장 방식 설정
const storage = multer.diskStorage({
  // 4-1) 경로 설정
  destination: (_req, _file, cb) => cb(null, uploadDir),
  // 4-2) 이름 설정
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const validExt = ['.jpg', '.jpeg', '.png', '.pdf', '.csv'].includes(ext)
      ? ext
      : '';
    // 4-3) 랜덤 문자열로` 반환: 중복 해결
    cb(null, crypto.randomUUID() + validExt);
    // 다른 방식도 가능
    // `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
  },
});

// 5) 허용 MIME 타입 필터링
const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback
) => {
  const validType = [
    'image/jpeg',
    'image/png',
    'application/pdf',
    'text/csv',
    'application/vnd.ms-excel',
  ].includes(file.mimetype);
  if (validType) {
    cb(null, true);
  } else {
    cb(new Error('잘못된 요청입니다'));
  }
};

const imageFileFilter = (
  _req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback
) => {
  const validType = ['image/jpeg', 'image/png'].includes(file.mimetype);
  if (validType) {
    cb(null, true);
  } else {
    cb(new Error('잘못된 요청입니다'));
  }
};

// 6) 최종 업로드 인스턴스
export const upload = multer({
  limits,
  storage,
  fileFilter,
});

export const imageUpload = multer({
  limits,
  storage,
  fileFilter: imageFileFilter,
});
