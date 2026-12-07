import type { Role } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        name: string;
        email: string;
        phone: string;
        role: Role;
        tokenVersion: number;
      };
    }
  }
}

export {};
