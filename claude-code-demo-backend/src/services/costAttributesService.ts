import { Client } from '@elastic/elasticsearch';
import config from '../config';
import type {
  CostOrganization,
  CostOrganizationWithTeams,
  CostTeam,
  CostProject,
  CostUser,
} from '../types';

const INDEX = config.indices.messageEvaluationDemo;

/** LOC is not stored in message_evaluation index; we return 0. Can be added when available. */
const NO_LOC = 0;

export async function getOrganizations(client: Client): Promise<CostOrganization[]> {
  const response = await client.search({
    index: INDEX,
    body: {
      size: 0,
      query: { match_all: {} },
      aggs: {
        by_org: {
          terms: {
            field: 'organization_name',
            size: 100,
            order: { _key: 'asc' },
          },
          aggs: {
            total_cost: { sum: { field: 'total_cost' } },
            total_tokens: { sum: { field: 'total_tokens' } },
            team_count: { cardinality: { field: 'team_id' } },
          },
        },
      },
    },
  });

  const buckets = (response.aggregations?.by_org as { buckets: Array<{
    key: string;
    total_cost: { value: number };
    total_tokens: { value: number };
    team_count: { value: number };
  }> })?.buckets ?? [];

  return buckets.map((b) => ({
    organizationId: b.key,
    organizationName: b.key,
    totalCost: b.total_cost?.value ?? 0,
    totalTokens: b.total_tokens?.value ?? 0,
    totalLoc: NO_LOC,
    teamCount: b.team_count?.value ?? 0,
  }));
}

/**
 * Fetch all organizations and for each organization fetch its teams.
 * Used by GET /api/cost-attributes/organizations to return orgs with nested teams.
 */
export async function getOrganizationsWithTeams(
  client: Client
): Promise<CostOrganizationWithTeams[]> {
  const orgs = await getOrganizations(client);
  const withTeams: CostOrganizationWithTeams[] = await Promise.all(
    orgs.map(async (org) => {
      const teams = await getTeamsByOrganization(client, org.organizationName);
      return { ...org, teams };
    })
  );
  return withTeams;
}

/** Match organization by name (works for both keyword and text.keyword mappings). */
function organizationFilter(organizationName: string): object {
  return {
    bool: {
      should: [
        { term: { organization_name: organizationName } },
        { term: { 'organization_name.keyword': organizationName } },
      ],
      minimum_should_match: 1,
    },
  };
}

export async function getTeamsByOrganization(
  client: Client,
  organizationName: string
): Promise<CostTeam[]> {
  const decoded = organizationName.trim();
  const response = await client.search({
    index: INDEX,
    body: {
      size: 0,
      query: {
        bool: {
          must: [organizationFilter(decoded)],
        },
      },
      aggs: {
        by_team: {
          terms: {
            field: 'team_id',
            size: 100,
            order: { _key: 'asc' },
          },
          aggs: {
            team_name: { terms: { field: 'team_name', size: 1 } },
            total_cost: { sum: { field: 'total_cost' } },
            total_tokens: { sum: { field: 'total_tokens' } },
            project_count: { cardinality: { field: 'project_name.keyword' } },
          },
        },
      },
    },
  });

  const buckets = (response.aggregations?.by_team as { buckets: Array<{
    key: string;
    team_name: { buckets: Array<{ key: string }> };
    total_cost: { value: number };
    total_tokens: { value: number };
    project_count: { value: number };
  }> })?.buckets ?? [];

  return buckets.map((b) => ({
    teamId: b.key,
    teamName: (b.team_name?.buckets?.[0]?.key as string) ?? b.key,
    totalCost: b.total_cost?.value ?? 0,
    totalTokens: b.total_tokens?.value ?? 0,
    totalLoc: NO_LOC,
    projectCount: b.project_count?.value ?? 0,
  }));
}

export async function getProjectsByTeam(
  client: Client,
  organizationName: string,
  teamId: string
): Promise<CostProject[]> {
  const response = await client.search({
    index: INDEX,
    body: {
      size: 0,
      query: {
        bool: {
          must: [
            organizationFilter(organizationName.trim()),
            { term: { team_id: teamId } },
          ],
        },
      },
      aggs: {
        by_project: {
          terms: {
            field: 'project_name.keyword',
            size: 100,
            order: { _key: 'asc' },
          },
          aggs: {
            total_cost: { sum: { field: 'total_cost' } },
            total_tokens: { sum: { field: 'total_tokens' } },
            user_count: { cardinality: { field: 'user.email' } },
          },
        },
      },
    },
  });

  const buckets = (response.aggregations?.by_project as { buckets: Array<{
    key: string;
    total_cost: { value: number };
    total_tokens: { value: number };
    user_count: { value: number };
  }> })?.buckets ?? [];

  return buckets.map((b) => ({
    projectId: b.key,
    projectName: b.key,
    totalCost: b.total_cost?.value ?? 0,
    totalTokens: b.total_tokens?.value ?? 0,
    totalLoc: NO_LOC,
    userCount: b.user_count?.value ?? 0,
  }));
}

export async function getUsersByProject(
  client: Client,
  organizationName: string,
  teamId: string,
  projectName: string
): Promise<CostUser[]> {
  const response = await client.search({
    index: INDEX,
    body: {
      size: 0,
      query: {
        bool: {
          must: [
            organizationFilter(organizationName.trim()),
            { term: { team_id: teamId } },
            {
              bool: {
                should: [
                  { term: { 'project_name.keyword': projectName } },
                  { term: { project_name: projectName } },
                ],
                minimum_should_match: 1,
              },
            },
          ],
        },
      },
      aggs: {
        by_user_email: {
          terms: {
            field: 'user.email',
            size: 100,
            order: { _key: 'asc' },
          },
          aggs: {
            user_name: { terms: { field: 'user.name.keyword', size: 1 } },
            total_cost: { sum: { field: 'total_cost' } },
            total_tokens: { sum: { field: 'total_tokens' } },
          },
        },
      },
    },
  });

  const buckets = (response.aggregations?.by_user_email as { buckets: Array<{
    key: string;
    user_name: { buckets: Array<{ key: string }> };
    total_cost: { value: number };
    total_tokens: { value: number };
  }> })?.buckets ?? [];

  return buckets.map((b) => ({
    userId: b.key,
    userEmail: b.key,
    userName: (b.user_name?.buckets?.[0]?.key as string) ?? b.key,
    totalCost: b.total_cost?.value ?? 0,
    totalTokens: b.total_tokens?.value ?? 0,
    totalLoc: NO_LOC,
  }));
}
