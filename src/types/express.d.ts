import type { Role } from '@prisma/client';

export interface UserContext {
  id: number;
  role: Role;
  email?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: UserContext;
      requestId?: string;
    }
  }
}

export {};
