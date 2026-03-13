import { Router, Request, Response } from 'express';
import { getElasticsearchClient } from '../config/elasticsearch';
import { getRequestId } from '../middleware/requestId';
import { fetchAllNotifications } from '../services/notificationsService';
import type { NotificationsApiResponse } from '../types';

const router = Router();

/**
 * GET /api/notifications
 * Fetches all notifications from the notifications index (index mapping assumed).
 */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  const requestId = getRequestId(req);
  const start = Date.now();

  const client = getElasticsearchClient();
  const notifications = await fetchAllNotifications(client);
  const duration_ms = Date.now() - start;

  const body: NotificationsApiResponse = {
    requestId,
    duration_ms,
    notifications,
  };
  res.json(body);
});

export default router;
