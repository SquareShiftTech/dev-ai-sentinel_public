import { Request, Response, NextFunction } from 'express';
import { getRequestId, getDurationMs } from './requestId';
import { createLogger } from '../utils/logger';

const logger = createLogger('errorHandler');

export interface ApiError extends Error {
  statusCode?: number;
  code?: string;
}

export function errorHandler(
  err: ApiError,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const requestId = getRequestId(req);
  const durationMs = getDurationMs(req);
  const statusCode = err.statusCode ?? 500;
  const message = err.message || 'Internal Server Error';

  logger.error('Request failed', {
    requestId,
    endpoint: req.originalUrl,
    method: req.method,
    duration_ms: durationMs,
    status: statusCode,
    error: message,
    stack: err.stack,
  });

  res.status(statusCode).json({
    requestId,
    error: {
      message,
      code: err.code ?? 'INTERNAL_ERROR',
    },
    duration_ms: durationMs,
  });
}

export function notFoundHandler(req: Request, res: Response, _next: NextFunction): void {
  const requestId = getRequestId(req);
  res.status(404).json({
    requestId,
    error: { message: 'Not Found', code: 'NOT_FOUND' },
  });
}
