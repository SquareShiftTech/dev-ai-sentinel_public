import type { DashboardTile } from "../types/tiles";
import type { CostBreakdownNode } from "../types/costBreakdown";

const MOCK_TILES: DashboardTile[] = [
  {
    tile_id: "tile_1",
    title: "Highest User Consumption Today",
    chartType: "bar",
    data: [
      { label: "Alice", value: 4200 },
      { label: "Bob", value: 3100 },
      { label: "Charlie", value: 2800 },
      { label: "Diana", value: 1900 },
      { label: "Eve", value: 1400 },
    ],
    layout: { x: 0, y: 0, w: 6, h: 4 },
    created_at: new Date().toISOString(),
  },
  {
    tile_id: "tile_2",
    title: "Token Usage Trend (7 Days)",
    chartType: "line",
    data: [
      { label: "Mon", value: 12400 },
      { label: "Tue", value: 18200 },
      { label: "Wed", value: 15600 },
      { label: "Thu", value: 21300 },
      { label: "Fri", value: 19800 },
      { label: "Sat", value: 8200 },
      { label: "Sun", value: 6100 },
    ],
    layout: { x: 6, y: 0, w: 6, h: 4 },
    created_at: new Date().toISOString(),
  },
];

const ANALYTICS_RESPONSES: Record<string, { title: string; chartType: "bar" | "line" | "pie"; data: Array<{ label: string; value: number }> }> = {
  consumption: {
    title: "Top Users by Token Consumption",
    chartType: "bar",
    data: [
      { label: "Alice", value: 5200 },
      { label: "Bob", value: 4100 },
      { label: "Charlie", value: 3600 },
      { label: "Diana", value: 2400 },
    ],
  },
  trend: {
    title: "Token Usage Trend",
    chartType: "line",
    data: [
      { label: "Week 1", value: 42000 },
      { label: "Week 2", value: 51000 },
      { label: "Week 3", value: 47000 },
      { label: "Week 4", value: 63000 },
    ],
  },
  failures: {
    title: "Top Prompts Causing Failures",
    chartType: "bar",
    data: [
      { label: "Code gen", value: 320 },
      { label: "Refactor", value: 180 },
      { label: "Debug", value: 140 },
      { label: "Test gen", value: 90 },
    ],
  },
  cost: {
    title: "Cost Distribution by Team",
    chartType: "pie",
    data: [
      { label: "Shield", value: 32400 },
      { label: "Observability", value: 28100 },
      { label: "Platform", value: 24500 },
      { label: "AI Infra", value: 22200 },
      { label: "Growth", value: 18230 },
    ],
  },
  default: {
    title: "Request Volume by Project",
    chartType: "bar",
    data: [
      { label: "LLM Obs", value: 312000 },
      { label: "Conv BI", value: 198000 },
      { label: "Tab→Looker", value: 142000 },
      { label: "TRIZ", value: 89000 },
    ],
  },
};

function detectIntent(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("consumption") || m.includes("top user")) return "consumption";
  if (m.includes("trend") || m.includes("7 day") || m.includes("week")) return "trend";
  if (m.includes("fail") || m.includes("error")) return "failures";
  if (m.includes("cost") || m.includes("spend") || m.includes("team")) return "cost";
  return "default";
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let tilesStore = [...MOCK_TILES];

export async function fetchDashboardTiles(): Promise<DashboardTile[]> {
  await delay(600);
  return [...tilesStore];
}

export async function createDashboardTile(tile: DashboardTile): Promise<DashboardTile> {
  await delay(300);
  tilesStore.push(tile);
  return tile;
}

export async function deleteDashboardTile(tileId: string): Promise<void> {
  await delay(300);
  tilesStore = tilesStore.filter((t) => t.tile_id !== tileId);
}

export async function sendAnalyticsChat(message: string): Promise<{
  reply: string;
  tile?: Omit<DashboardTile, "tile_id" | "layout" | "created_at">;
  action?: "remove";
  targetTitle?: string;
}> {
  await delay(1200);
  const m = message.toLowerCase();

  if (m.includes("remove") || m.includes("delete")) {
    const titleMatch = m.replace(/remove|delete|the|chart|tile/gi, "").trim();
    return {
      reply: `I've removed the tile matching "${titleMatch}".`,
      action: "remove",
      targetTitle: titleMatch,
    };
  }

  const intent = detectIntent(message);
  const resp = ANALYTICS_RESPONSES[intent];
  return {
    reply: `Here's the visualization for: ${resp.title}`,
    tile: { title: resp.title, chartType: resp.chartType, data: resp.data },
  };
}

const MOCK_COST_TREE: CostBreakdownNode = {
  id: "org_total",
  name: "Organization Total",
  type: "organization",
  metrics: { cost: 125430, tokens: 82200000, loc: 420000, requests: 2450000, errors: 14500, avgLatencyMs: 380 },
  children: [
    {
      id: "team_shield",
      name: "Shield Team",
      type: "team",
      metrics: { cost: 32400, tokens: 21000000, loc: 81000, requests: 630000, errors: 2100, avgLatencyMs: 330 },
      children: [
        {
          id: "proj_pf",
          name: "Prompt Firewall",
          type: "project",
          metrics: { cost: 18200, tokens: 11200000, loc: 32000, requests: 312000, errors: 900, avgLatencyMs: 290 },
          children: [
            { id: "u_alice", name: "Alice", type: "user", metrics: { cost: 4200, tokens: 2800000, loc: 9000, requests: 72000, errors: 180, avgLatencyMs: 260 } },
            { id: "u_bob", name: "Bob", type: "user", metrics: { cost: 8100, tokens: 5200000, loc: 14000, requests: 148000, errors: 420, avgLatencyMs: 310 } },
            { id: "u_charlie", name: "Charlie", type: "user", metrics: { cost: 5900, tokens: 3200000, loc: 9000, requests: 92000, errors: 300, avgLatencyMs: 280 } },
          ],
        },
        {
          id: "proj_ad",
          name: "Attack Detection",
          type: "project",
          metrics: { cost: 14200, tokens: 9800000, loc: 49000, requests: 318000, errors: 1200, avgLatencyMs: 370 },
          children: [
            { id: "u_diana", name: "Diana", type: "user", metrics: { cost: 7100, tokens: 4900000, loc: 24000, requests: 159000, errors: 600, avgLatencyMs: 360 } },
            { id: "u_eve", name: "Eve", type: "user", metrics: { cost: 7100, tokens: 4900000, loc: 25000, requests: 159000, errors: 600, avgLatencyMs: 380 } },
          ],
        },
      ],
    },
    {
      id: "team_obs",
      name: "Observability Team",
      type: "team",
      metrics: { cost: 28100, tokens: 18200000, loc: 96000, requests: 520000, errors: 3800, avgLatencyMs: 350 },
      children: [
        {
          id: "proj_ci",
          name: "Cost Insights",
          type: "project",
          metrics: { cost: 16100, tokens: 10400000, loc: 52000, requests: 290000, errors: 2100, avgLatencyMs: 340 },
          children: [
            { id: "u_frank", name: "Frank", type: "user", metrics: { cost: 8200, tokens: 5300000, loc: 26000, requests: 148000, errors: 1100, avgLatencyMs: 330 } },
            { id: "u_grace", name: "Grace", type: "user", metrics: { cost: 7900, tokens: 5100000, loc: 26000, requests: 142000, errors: 1000, avgLatencyMs: 350 } },
          ],
        },
        {
          id: "proj_tm",
          name: "Token Monitoring",
          type: "project",
          metrics: { cost: 12000, tokens: 7800000, loc: 44000, requests: 230000, errors: 1700, avgLatencyMs: 360 },
          children: [
            { id: "u_hank", name: "Hank", type: "user", metrics: { cost: 6200, tokens: 4000000, loc: 22000, requests: 118000, errors: 900, avgLatencyMs: 350 } },
            { id: "u_ivy", name: "Ivy", type: "user", metrics: { cost: 5800, tokens: 3800000, loc: 22000, requests: 112000, errors: 800, avgLatencyMs: 370 } },
          ],
        },
      ],
    },
    {
      id: "team_plat",
      name: "Platform Team",
      type: "team",
      metrics: { cost: 24500, tokens: 16000000, loc: 88000, requests: 480000, errors: 3200, avgLatencyMs: 390 },
      children: [
        {
          id: "proj_db",
          name: "Dashboard Builder",
          type: "project",
          metrics: { cost: 14500, tokens: 9500000, loc: 50000, requests: 280000, errors: 1800, avgLatencyMs: 380 },
          children: [
            { id: "u_jack", name: "Jack", type: "user", metrics: { cost: 7300, tokens: 4800000, loc: 25000, requests: 140000, errors: 900, avgLatencyMs: 370 } },
            { id: "u_kate", name: "Kate", type: "user", metrics: { cost: 7200, tokens: 4700000, loc: 25000, requests: 140000, errors: 900, avgLatencyMs: 390 } },
          ],
        },
        {
          id: "proj_ua",
          name: "Usage Analytics",
          type: "project",
          metrics: { cost: 10000, tokens: 6500000, loc: 38000, requests: 200000, errors: 1400, avgLatencyMs: 400 },
          children: [
            { id: "u_leo", name: "Leo", type: "user", metrics: { cost: 5200, tokens: 3400000, loc: 20000, requests: 104000, errors: 720, avgLatencyMs: 395 } },
            { id: "u_mia", name: "Mia", type: "user", metrics: { cost: 4800, tokens: 3100000, loc: 18000, requests: 96000, errors: 680, avgLatencyMs: 405 } },
          ],
        },
      ],
    },
    {
      id: "team_ai",
      name: "AI Infra Team",
      type: "team",
      metrics: { cost: 22200, tokens: 14500000, loc: 82000, requests: 440000, errors: 2900, avgLatencyMs: 400 },
      children: [
        {
          id: "proj_mp",
          name: "Model Pipeline",
          type: "project",
          metrics: { cost: 12200, tokens: 8000000, loc: 44000, requests: 240000, errors: 1500, avgLatencyMs: 390 },
          children: [
            { id: "u_noah", name: "Noah", type: "user", metrics: { cost: 6200, tokens: 4100000, loc: 22000, requests: 122000, errors: 780, avgLatencyMs: 385 } },
            { id: "u_olivia", name: "Olivia", type: "user", metrics: { cost: 6000, tokens: 3900000, loc: 22000, requests: 118000, errors: 720, avgLatencyMs: 395 } },
          ],
        },
        {
          id: "proj_fg",
          name: "Fine-tuning Gateway",
          type: "project",
          metrics: { cost: 10000, tokens: 6500000, loc: 38000, requests: 200000, errors: 1400, avgLatencyMs: 410 },
          children: [
            { id: "u_paul", name: "Paul", type: "user", metrics: { cost: 5100, tokens: 3300000, loc: 19000, requests: 102000, errors: 720, avgLatencyMs: 405 } },
            { id: "u_quinn", name: "Quinn", type: "user", metrics: { cost: 4900, tokens: 3200000, loc: 19000, requests: 98000, errors: 680, avgLatencyMs: 415 } },
          ],
        },
      ],
    },
    {
      id: "team_growth",
      name: "Growth Team",
      type: "team",
      metrics: { cost: 18230, tokens: 12500000, loc: 73000, requests: 380000, errors: 2500, avgLatencyMs: 410 },
      children: [
        {
          id: "proj_onb",
          name: "Onboarding Flow",
          type: "project",
          metrics: { cost: 10230, tokens: 7000000, loc: 40000, requests: 210000, errors: 1400, avgLatencyMs: 400 },
          children: [
            { id: "u_rachel", name: "Rachel", type: "user", metrics: { cost: 5300, tokens: 3600000, loc: 21000, requests: 108000, errors: 720, avgLatencyMs: 395 } },
            { id: "u_sam", name: "Sam", type: "user", metrics: { cost: 4930, tokens: 3400000, loc: 19000, requests: 102000, errors: 680, avgLatencyMs: 405 } },
          ],
        },
        {
          id: "proj_ret",
          name: "Retention Engine",
          type: "project",
          metrics: { cost: 8000, tokens: 5500000, loc: 33000, requests: 170000, errors: 1100, avgLatencyMs: 420 },
          children: [
            { id: "u_tina", name: "Tina", type: "user", metrics: { cost: 4100, tokens: 2800000, loc: 17000, requests: 87000, errors: 560, avgLatencyMs: 415 } },
            { id: "u_uma", name: "Uma", type: "user", metrics: { cost: 3900, tokens: 2700000, loc: 16000, requests: 83000, errors: 540, avgLatencyMs: 425 } },
          ],
        },
      ],
    },
  ],
};

export async function fetchCostBreakdown(_params?: { range?: string }): Promise<CostBreakdownNode> {
  await delay(800);
  return MOCK_COST_TREE;
}
