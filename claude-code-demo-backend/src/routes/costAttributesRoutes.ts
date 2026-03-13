import { Router, Request, Response } from 'express';
import { getElasticsearchClient } from '../config/elasticsearch';
import {
  getOrganizationsWithTeams,
  getTeamsByOrganization,
  getProjectsByTeam,
  getUsersByProject,
} from '../services/costAttributesService';

const router = Router();

function isIndexNotFound(err: unknown): boolean {
  const msg = (err as Error).message ?? String(err);
  return msg.includes('index_not_found') || msg.includes('no such index');
}

/**
 * GET /api/cost-attributes/organizations
 * Returns organizations with sum of cost, tokens, LOC, team count, and nested teams for each org.
 * Returns 404 with empty organizations if the index does not exist.
 */
router.get('/organizations', async (_req: Request, res: Response): Promise<void> => {
  try {
    const client = getElasticsearchClient();
    const data = await getOrganizationsWithTeams(client);
    res.json({ organizations: data });
  } catch (err) {
    if (isIndexNotFound(err)) {
      res.status(404).json({
        error: 'Index not found',
        message: (err as Error).message ?? 'Cost attributes index does not exist',
        organizations: [],
      });
      return;
    }
    throw err;
  }
});

/**
 * GET /api/cost-attributes/organizations/:organizationName/teams
 * Returns teams under the given organization with cost, tokens, LOC, and project count.
 */
router.get(
  '/organizations/:organizationName/teams',
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { organizationName } = req.params;
      const decoded = decodeURIComponent(organizationName || '').trim();
      if (!decoded) {
        res.status(400).json({ error: 'organizationName is required', teams: [] });
        return;
      }
      const client = getElasticsearchClient();
      const data = await getTeamsByOrganization(client, decoded);
      res.json({ teams: data });
    } catch (err) {
      if (isIndexNotFound(err)) {
        res.status(404).json({
          error: 'Index not found',
          message: (err as Error).message ?? 'Cost attributes index does not exist',
          teams: [],
        });
        return;
      }
      const message = err instanceof Error ? err.message : 'Unknown error';
      res.status(500).json({
        error: 'Failed to fetch teams',
        detail: message,
        teams: [],
      });
    }
  }
);

/**
 * GET /api/cost-attributes/organizations/:organizationName/teams/:teamId/projects
 * Returns projects under the given team with cost, tokens, LOC, and user count.
 */
router.get(
  '/organizations/:organizationName/teams/:teamId/projects',
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { organizationName, teamId } = req.params;
      const client = getElasticsearchClient();
      const data = await getProjectsByTeam(
        client,
        decodeURIComponent(organizationName),
        decodeURIComponent(teamId)
      );
      res.json({ projects: data });
    } catch (err) {
      if (isIndexNotFound(err)) {
        res.status(404).json({
          error: 'Index not found',
          message: (err as Error).message ?? 'Cost attributes index does not exist',
          projects: [],
        });
        return;
      }
      throw err;
    }
  }
);

/**
 * GET /api/cost-attributes/organizations/:organizationName/teams/:teamId/projects/:projectName/users
 * Returns users under the given project with cost, tokens, and LOC.
 */
router.get(
  '/organizations/:organizationName/teams/:teamId/projects/:projectName/users',
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { organizationName, teamId, projectName } = req.params;
      const client = getElasticsearchClient();
      const data = await getUsersByProject(
        client,
        decodeURIComponent(organizationName),
        decodeURIComponent(teamId),
        decodeURIComponent(projectName)
      );
      res.json({ users: data });
    } catch (err) {
      if (isIndexNotFound(err)) {
        res.status(404).json({
          error: 'Index not found',
          message: (err as Error).message ?? 'Cost attributes index does not exist',
          users: [],
        });
        return;
      }
      throw err;
    }
  }
);

export default router;
