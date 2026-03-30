import type { Request, Response } from 'express';
import { likeService } from './like.service.js';

export const likeController = {
  toggleNovelLike: async (req: Request, res: Response) => {
    const result = await likeService.toggleNovelLike(
      req.user!,
      Number(req.params.novelId)
    );
    res.json(result);
  },

  toggleNovelBookmark: async (req: Request, res: Response) => {
    const result = await likeService.toggleNovelBookmark(
      req.user!,
      Number(req.params.novelId)
    );
    res.json(result);
  },

  toggleChapterLike: async (req: Request, res: Response) => {
    const result = await likeService.toggleChapterLike(
      req.user!,
      Number(req.params.chapterId)
    );
    res.json(result);
  },

  toggleCommentLike: async (req: Request, res: Response) => {
    const result = await likeService.toggleCommentLike(
      req.user!,
      Number(req.params.commentId)
    );
    res.json(result);
  },
};
