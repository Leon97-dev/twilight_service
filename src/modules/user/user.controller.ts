import type { Request, Response } from 'express';
import { ValidationError } from '../../middleware/error-handler.js';
import { clearAuthCookies } from '../auth/auth.token.js';
import { userService } from './user.service.js';

export const userController = {
  getMe: async (req: Request, res: Response) => {
    const result = await userService.getMe(req.user!.id);
    res.json(result);
  },

  updateMe: async (req: Request, res: Response) => {
    const result = await userService.updateMe(req.user!.id, req.body);
    res.json(result);
  },

  uploadAvatar: async (req: Request, res: Response) => {
    if (!req.file) {
      throw new ValidationError('업로드할 프로필 이미지 파일이 필요합니다.');
    }

    const result = await userService.uploadAvatar(req.user!.id, req.file);
    res.json(result);
  },

  verifyIdentity: async (req: Request, res: Response) => {
    const result = await userService.verifyIdentity(req.user!.id);
    res.json(result);
  },

  verifyAdult: async (req: Request, res: Response) => {
    const result = await userService.verifyAdult(req.user!.id);
    res.json(result);
  },

  linkSocialAccount: async (req: Request, res: Response) => {
    const result = await userService.linkSocialAccount(
      req.user!.id,
      req.params.provider as 'GOOGLE' | 'NAVER' | 'KAKAO'
    );
    res.json(result);
  },

  unlinkSocialAccount: async (req: Request, res: Response) => {
    const result = await userService.unlinkSocialAccount(
      req.user!.id,
      req.params.provider as 'GOOGLE' | 'NAVER' | 'KAKAO'
    );
    res.json(result);
  },

  registerReferralCode: async (req: Request, res: Response) => {
    const result = await userService.registerReferralCode(req.user!.id, req.body);
    res.json(result);
  },

  deleteMe: async (req: Request, res: Response) => {
    const result = await userService.deleteMe(req.user!.id, req.body);
    clearAuthCookies(res);
    res.json(result);
  },
};
