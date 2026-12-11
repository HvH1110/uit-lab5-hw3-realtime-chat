import type { NextFunction, Request, Response } from 'express';

export interface VerifiedFirebaseUser {
  uid: string;
  email?: string;
}

export type TokenVerifier = (token: string) => Promise<VerifiedFirebaseUser>;

export interface AuthenticatedRequest extends Request {
  user?: VerifiedFirebaseUser;
}

export function createVerifyFirebaseToken(verifyToken: TokenVerifier) {
  return async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing token' });
      return;
    }

    const token = authHeader.split('Bearer ')[1]?.trim();
    if (!token) {
      res.status(401).json({ error: 'Missing token' });
      return;
    }

    try {
      req.user = await verifyToken(token);
      next();
    } catch {
      res.status(401).json({ error: 'Unauthorized' });
    }
  };
}
