import type { Request, Response } from 'express';
import { chapterService } from './chapter.service.js';

export const chapterController = {
  listPublicChapters: async (req: Request, res: Response) => {
    const result = await chapterService.listPublicChapters(
      Number(req.params.novelId),
      (req.query.sort as 'latest' | 'oldest') ?? 'latest'
    );
    res.json(result);
  },

  getPublicChapter: async (req: Request, res: Response) => {
    const result = await chapterService.getPublicChapter(
      Number(req.params.novelId),
      Number(req.params.chapterNumber),
      req.user
    );
    res.json(result);
  },

  purchaseChapter: async (req: Request, res: Response) => {
    const result = await chapterService.purchaseChapter(
      req.user!,
      Number(req.params.chapterId)
    );
    res.json(result);
  },

  listManageChapters: async (req: Request, res: Response) => {
    const result = await chapterService.listManageChapters(
      req.user!,
      Number(req.params.novelId)
    );
    res.json(result);
  },

  getManageChapter: async (req: Request, res: Response) => {
    const result = await chapterService.getManageChapter(
      req.user!,
      Number(req.params.chapterId)
    );
    res.json(result);
  },

  createChapter: async (req: Request, res: Response) => {
    const result = await chapterService.createChapter(
      req.user!,
      Number(req.params.novelId),
      req.body
    );
    res.status(201).json(result);
  },

  updateChapter: async (req: Request, res: Response) => {
    const result = await chapterService.updateChapter(
      req.user!,
      Number(req.params.chapterId),
      req.body
    );
    res.json(result);
  },

  deleteChapter: async (req: Request, res: Response) => {
    const result = await chapterService.deleteChapter(
      req.user!,
      Number(req.params.chapterId)
    );
    res.json(result);
  },
};
