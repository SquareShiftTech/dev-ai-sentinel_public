// Use relative /api so Vite proxy can forward to proxy server (npm run proxy)
const USE_MOCK = false;

import {
  generateUsageData, getAdoptionByTeam, getCostByTeamModel,
  getDailyTrend, getModelDistribution, getKPISummary,
  getErrorTrend, getTopUsers, getUseCaseBreakdown,
  getHourlyHeatmap, getLatencyPercentiles, getCostPerRequest,
} from './mockData.js';

let _cache = null;
function getMockData() { if (!_cache) _cache = generateUsageData(); return _cache; }

async function fetchFromES(endpoint, params) {
  try {
    const res = await fetch(`/api/es/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error(`ES returned ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn(`[ES FALLBACK] ${endpoint}: ${err.message} — using mock data`);
    return null;
  }
}

export async function queryAdoption(params = {}) {
  if (USE_MOCK) return getAdoptionByTeam(getMockData());
  const data = await fetchFromES('adoption', params);
  return data ?? getAdoptionByTeam(getMockData());
}

export async function queryCostBreakdown(params = {}) {
  if (USE_MOCK) return getCostByTeamModel(getMockData());
  const data = await fetchFromES('cost-breakdown', params);
  return data ?? getCostByTeamModel(getMockData());
}

export async function queryTrend(params = {}) {
  if (USE_MOCK) return getDailyTrend(getMockData());
  const data = await fetchFromES('trend', params);
  return data ?? getDailyTrend(getMockData());
}

export async function queryModelDist(params = {}) {
  if (USE_MOCK) return getModelDistribution(getMockData());
  const data = await fetchFromES('model-distribution', params);
  return data ?? getModelDistribution(getMockData());
}

export async function queryKPIs(params = {}) {
  if (USE_MOCK) return getKPISummary(getMockData());
  const data = await fetchFromES('kpis', params);
  return data ?? getKPISummary(getMockData());
}

export async function queryErrors(params = {}) {
  if (USE_MOCK) return getErrorTrend();
  const data = await fetchFromES('errors', params);
  return data ?? getErrorTrend();
}

export async function queryTopUsers(params = {}) {
  if (USE_MOCK) return getTopUsers();
  const data = await fetchFromES('top-users', params);
  return data ?? getTopUsers();
}

export async function queryUseCases(params = {}) {
  if (USE_MOCK) return getUseCaseBreakdown();
  const data = await fetchFromES('use-cases', params);
  return data ?? getUseCaseBreakdown();
}

export async function queryHourlyHeatmap(params = {}) {
  if (USE_MOCK) return getHourlyHeatmap();
  const data = await fetchFromES('hourly-heatmap', params);
  return data ?? getHourlyHeatmap();
}

export async function queryLatencyPercentiles(params = {}) {
  if (USE_MOCK) return getLatencyPercentiles();
  const data = await fetchFromES('latency-percentiles', params);
  return data ?? getLatencyPercentiles();
}

export async function queryCostPerRequest(params = {}) {
  if (USE_MOCK) return getCostPerRequest();
  const data = await fetchFromES('cost-per-request', params);
  return data ?? getCostPerRequest();
}

export async function queryOrgHierarchy(params = {}) {
  if (USE_MOCK) return null; // OrgHierarchyTree uses its own embedded MOCK_ORG when data is null
  const data = await fetchFromES('org-hierarchy', params);
  return data ?? null; // null triggers embedded mock in OrgHierarchyTree
}
