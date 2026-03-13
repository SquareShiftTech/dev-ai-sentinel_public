import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

export interface RequestContext {
  requestId: string;
  startTime: number;
}

declare global {
  namespace Express {
    interface Request {
      context?: RequestContext;
    }
  }
}

export function requestIdMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const requestId = (req.headers['x-request-id'] as string) || uuidv4();
  const startTime = Date.now();
  req.context = { requestId, startTime };
  next();
}

export function getRequestId(req: Request): string {
  return req.context?.requestId ?? 'unknown';
}

export function getDurationMs(req: Request): number {
  if (!req.context?.startTime) return 0;
  return Date.now() - req.context.startTime;
}
