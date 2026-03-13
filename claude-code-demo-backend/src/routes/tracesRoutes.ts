import { Router, Request, Response } from 'express';
import { getElasticsearchClient } from '../config/elasticsearch';
import { getRequestId } from '../middleware/requestId';
import { fetchAllTraces } from '../services/tracesService';
import type { TracesApiResponse } from '../types';

const router = Router();

function isIndexNotFound(err: unknown): boolean {
  const msg = (err as Error).message ?? String(err);
  return msg.includes('index_not_found') || msg.includes('no such index');
}

/**
 * GET /api/traces
 * Fetches all traces from the message evaluation index. Returns 404 if the index does not exist.
 */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  const requestId = getRequestId(req);
  const start = Date.now();

  try {
    const client = getElasticsearchClient();
    const traces = await fetchAllTraces(client);
    const duration_ms = Date.now() - start;

    const body: TracesApiResponse = {
      requestId,
      duration_ms,
      traces,
    };
    res.json(body);
  } catch (err) {
    if (isIndexNotFound(err)) {
      res.status(404).json({
        error: 'Index not found',
        message: (err as Error).message ?? 'Traces index does not exist',
      });
      return;
    }
    throw err;
  }
});

export default router;
