import type { Request, Response } from 'express';
import { novelService } from './novel.service.js';
import type { PublicNovelListQuery } from './novel.validator.js';

export const novelController = {
  getHomeSections: async (_req: Request, res: Response) => {
    const result = await novelService.getHomeSections();
    res.json(result);
  },

  listPublic: async (req: Request, res: Response) => {
    const result = await novelService.listPublic(
      req.query as PublicNovelListQuery
    );
    res.json(result);
  },

  getPublicNovel: async (req: Request, res: Response) => {
    const result = await novelService.getPublicNovel(Number(req.params.novelId));
    res.json(result);
  },

  listFavorites: async (req: Request, res: Response) => {
    const result = await novelService.listFavorites(req.user!);
    res.json(result);
  },

  listMine: async (req: Request, res: Response) => {
    const result = await novelService.listMine(req.user!);
    res.json(result);
  },

  getMine: async (req: Request, res: Response) => {
    const result = await novelService.getMine(
      req.user!,
      Number(req.params.novelId)
    );
    res.json(result);
  },

  createNovel: async (req: Request, res: Response) => {
    const result = await novelService.createNovel(req.user!, req.body);
    res.status(201).json(result);
  },

  updateNovel: async (req: Request, res: Response) => {
    const result = await novelService.updateNovel(
      req.user!,
      Number(req.params.novelId),
      req.body
    );
    res.json(result);
  },

  deleteNovel: async (req: Request, res: Response) => {
    const result = await novelService.deleteNovel(
      req.user!,
      Number(req.params.novelId)
    );
    res.json(result);
  },
};
