// ═══ MOCK DATA — works instantly, swap to ES later ═══
const TEAMS = ['Platform', 'Backend', 'Frontend', 'ML-AI', 'DevOps', 'Mobile'];
const MODELS = ['opus-4', 'sonnet-4', 'haiku-4-5'];
const USE_CASES = ['code-generation', 'code-review', 'debugging', 'documentation', 'chat', 'data-analysis', 'testing'];

function rand(min, max) { return Math.floor(Math.random() * (max - min + 1) + min); }

export function generateUsageData() {
  const data = [];
  for (let d = 13; d >= 0; d--) {
    const date = new Date();
    date.setDate(date.getDate() - d);
    TEAMS.forEach(team => {
      MODELS.forEach(model => {
        data.push({
          '@timestamp': date.toISOString(),
          team_id: team.toLowerCase().replace(/\//g, '-').replace(/\s/g, '-'),
          team_name: team,
          model,
          request_count: rand(50, 500),
          total_tokens: rand(10000, 500000),
          cost_usd: +(Math.random() * 100 + 10).toFixed(2),
          active_users: rand(3, 25),
          total_users: rand(20, 40),
          error_count: rand(0, 15),
          avg_latency_ms: rand(200, 3000),
        });
      });
    });
  }
  return data;
}

export function getAdoptionByTeam(data) {
  const grouped = {};
  data.forEach(d => {
    if (!grouped[d.team_name]) grouped[d.team_name] = { team: d.team_name, active: 0, total: 0 };
    grouped[d.team_name].active = Math.max(grouped[d.team_name].active, d.active_users);
    grouped[d.team_name].total = Math.max(grouped[d.team_name].total, d.total_users);
  });
  return Object.values(grouped).map(t => ({ ...t, rate: Math.round((t.active / t.total) * 100) }));
}

export function getCostByTeamModel(data) {
  const grouped = {};
  data.forEach(d => {
    if (!grouped[d.team_name]) grouped[d.team_name] = { team: d.team_name };
    const key = d.model.replace(/-/g, '_');
    grouped[d.team_name][key] = (grouped[d.team_name][key] || 0) + d.cost_usd;
  });
  return Object.values(grouped).map(t => {
    Object.keys(t).forEach(k => { if (k !== 'team') t[k] = +t[k].toFixed(0); });
    return t;
  });
}

export function getDailyTrend(data) {
  const grouped = {};
  data.forEach(d => {
    const day = d['@timestamp'].split('T')[0];
    if (!grouped[day]) grouped[day] = { date: day, requests: 0, cost: 0, tokens: 0 };
    grouped[day].requests += d.request_count;
    grouped[day].cost += d.cost_usd;
    grouped[day].tokens += d.total_tokens;
  });
  return Object.values(grouped).map(d => ({
    ...d, cost: +d.cost.toFixed(0),
    date: new Date(d.date).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
  }));
}

export function getModelDistribution(data) {
  const grouped = {};
  data.forEach(d => { grouped[d.model] = (grouped[d.model] || 0) + d.request_count; });
  const DISPLAY = { 'opus-4': 'Opus 4', 'sonnet-4': 'Sonnet 4', 'haiku-4-5': 'Haiku 4.5' };
  return Object.entries(grouped).map(([name, value]) => ({ name: DISPLAY[name] ?? name, value }));
}

export function getKPISummary(data) {
  const totalRequests = data.reduce((s, d) => s + d.request_count, 0);
  const totalCost = +data.reduce((s, d) => s + d.cost_usd, 0).toFixed(0);
  const teams = [...new Set(data.map(d => d.team_name))];
  const adoptionRates = teams.map(t => {
    const rows = data.filter(d => d.team_name === t);
    const active = Math.max(...rows.map(r => r.active_users));
    const total = Math.max(...rows.map(r => r.total_users));
    return total > 0 ? (active / total) * 100 : 0;
  });
  const adoptionRate = Math.round(adoptionRates.reduce((s, r) => s + r, 0) / adoptionRates.length);
  const avgLatency = Math.round(data.reduce((s, d) => s + d.avg_latency_ms, 0) / data.length);
  return { totalRequests, totalCost, adoptionRate, avgLatency };
}

export function getErrorTrend() {
  const days = 14;
  return Array.from({ length: days }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (days - 1 - i));
    return {
      date: d.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
      rate_limit: rand(5, 40), context_length: rand(2, 20), server_error: rand(1, 15),
      timeout: rand(0, 8), auth_error: rand(0, 4),
    };
  });
}

export function getTopUsers() {
  const USERS = ['Nina Ivanova', 'Omar Farouk', 'Lin Wei', 'Priya Sharma', 'Marcus Johnson', 'Hannah Green', 'Raj Gupta', 'Fatima Al-Sayed', 'Kevin Zhang', 'Tom Baker'];
  return USERS.map((user, i) => ({
    user,
    requests: rand(300 - i * 20, 500 - i * 15),
    cost: +(rand(50, 300 - i * 20) + Math.random() * 10).toFixed(2),
    latency: rand(400, 1800),
  })).sort((a, b) => b.requests - a.requests);
}

export function getUseCaseBreakdown() {
  return USE_CASES.map(useCase => ({
    useCase,
    requests: rand(200, 1800),
    tokens: rand(50000, 500000),
  })).sort((a, b) => b.requests - a.requests);
}

export function getHourlyHeatmap() {
  const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  return Array.from({ length: 24 }, (_, hour) => {
    const isBusinessHour = hour >= 9 && hour <= 18;
    const isEvening = hour >= 18 && hour <= 22;
    const base = isBusinessHour ? rand(30, 80) : isEvening ? rand(10, 35) : rand(0, 15);
    const row = { hour };
    DAY_KEYS.forEach((d, di) => {
      row[d] = di >= 5 ? Math.round(base * 0.3) : base + rand(-10, 10);
    });
    return row;
  });
}

export function getLatencyPercentiles() {
  const days = 14;
  let p50 = rand(400, 600), p90 = rand(900, 1200), p99 = rand(2000, 2800);
  return Array.from({ length: days }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (days - 1 - i));
    p50 = Math.max(200, Math.min(800, p50 + rand(-30, 30)));
    p90 = Math.max(p50 + 200, Math.min(1600, p90 + rand(-50, 50)));
    p99 = Math.max(p90 + 300, Math.min(3500, p99 + rand(-80, 80)));
    return {
      date: d.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
      p50, p90, p99,
    };
  });
}

export function getCostPerRequest() {
  const days = 14;
  let cpr = 0.0045 + Math.random() * 0.002;
  return Array.from({ length: days }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (days - 1 - i));
    cpr = Math.max(0.001, Math.min(0.01, cpr + (Math.random() - 0.52) * 0.0003));
    return {
      date: d.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
      costPerRequest: +cpr.toFixed(5),
    };
  });
}
