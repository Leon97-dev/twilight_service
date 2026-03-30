import type { Request, Response } from 'express';
import { commentService } from './comment.service.js';

export const commentController = {
  listByChapter: async (req: Request, res: Response) => {
    const result = await commentService.listByChapter(
      Number(req.params.chapterId),
      req.user
    );
    res.json(result);
  },

  createComment: async (req: Request, res: Response) => {
    const result = await commentService.createComment(
      req.user!,
      Number(req.params.chapterId),
      req.body
    );
    res.status(201).json(result);
  },

  updateComment: async (req: Request, res: Response) => {
    const result = await commentService.updateComment(
      req.user!,
      Number(req.params.commentId),
      req.body
    );
    res.json(result);
  },

  deleteComment: async (req: Request, res: Response) => {
    const result = await commentService.deleteComment(
      req.user!,
      Number(req.params.commentId)
    );
    res.json(result);
  },

  reportComment: async (req: Request, res: Response) => {
    const result = await commentService.reportComment(
      req.user!,
      Number(req.params.commentId),
      req.body
    );
    res.json(result);
  },

  blockComment: async (req: Request, res: Response) => {
    const result = await commentService.blockComment(
      req.user!,
      Number(req.params.commentId)
    );
    res.json(result);
  },

  unblockComment: async (req: Request, res: Response) => {
    const result = await commentService.unblockComment(
      req.user!,
      Number(req.params.commentId)
    );
    res.json(result);
  },

  listReports: async (req: Request, res: Response) => {
    const result = await commentService.listReports(req.user!, req.query);
    res.json(result);
  },

  resolveReport: async (req: Request, res: Response) => {
    const result = await commentService.resolveReport(
      req.user!,
      Number(req.params.reportId),
      req.body
    );
    res.json(result);
  },

  adminDeleteComment: async (req: Request, res: Response) => {
    const result = await commentService.adminDeleteComment(
      req.user!,
      Number(req.params.commentId)
    );
    res.json(result);
  },
};
