import { Router, Request, Response } from 'express';
import { getElasticsearchClient } from '../config/elasticsearch';
import { getUsers } from '../services/usersService';

const router = Router();

/**
 * GET /api/users
 * Fetches all users from the INDEX_USERS index.
 * Documents are expected to have shape: { user: { name, email } }.
 * Returns { users: [ { id, name, email }, ... ] }.
 */
router.get('/', async (_req: Request, res: Response): Promise<void> => {
  try {
    const client = getElasticsearchClient();
    const users = await getUsers(client);
    res.json({ users });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch users';
    res.status(500).json({
      error: 'Failed to fetch users',
      detail: message,
      users: [],
    });
  }
});

export default router;
