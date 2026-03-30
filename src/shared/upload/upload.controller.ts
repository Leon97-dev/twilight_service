import type { Request, Response } from 'express';
import uploadService from './upload.service.js';

// =================================
// ⭐️ 업로드 관련 컨트롤러
// =================================
export const uploadController = {
  // 1) 이미지 업로드
  async upload(req: Request, res: Response): Promise<void> {
    if (!req.file) {
      res.status(400).json({ message: '이미지가 필요합니다.' });
      return;
    }

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const imageUrl = await uploadService.getImageUrl(req.file, baseUrl);

    res.status(200).json({ imageUrl });
  },
};

export default uploadController;
