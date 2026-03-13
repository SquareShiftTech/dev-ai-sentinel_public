import { useState, useEffect, Suspense, lazy } from 'react';
import {
  queryAdoption, queryCostBreakdown, queryTrend, queryModelDist, queryKPIs,
  queryErrors, queryTopUsers, queryUseCases,
  queryHourlyHeatmap, queryLatencyPercentiles, queryCostPerRequest, queryOrgHierarchy,
} from './data/esClient.js';

const widgetComponents = {
  'adoption-chart':    lazy(() => import('./widgets/AdoptionChart.jsx')),
  'cost-breakdown':    lazy(() => import('./widgets/CostBreakDown.jsx')),
  'trend-chart':       lazy(() => import('./widgets/TrendChart.jsx')),
  'model-pie':         lazy(() => import('./widgets/ModelPie.jsx')),
  'kpi-cards':         lazy(() => import('./widgets/KPICards.jsx')),
  'error-trend':       lazy(() => import('./widgets/ErrorTrend.jsx')),
  'top-users':         lazy(() => import('./widgets/TopUsersTable.jsx')),
  'usecase-breakdown': lazy(() => import('./widgets/UseCaseBreakdown.jsx')),
  'hourly-heatmap':    lazy(() => import('./widgets/HourlyHeatmap.jsx')),
  'latency-chart':     lazy(() => import('./widgets/LatencyChart.jsx')),
  'cost-per-request':  lazy(() => import('./widgets/CostPerRequest.jsx')),
  'org-hierarchy':     lazy(() => import('./widgets/OrgHierarchyTree.jsx')),
};

const fetchers = {
  'adoption-chart': queryAdoption, 'cost-breakdown': queryCostBreakdown, 'trend-chart': queryTrend,
  'model-pie': queryModelDist, 'kpi-cards': queryKPIs, 'error-trend': queryErrors,
  'top-users': queryTopUsers, 'usecase-breakdown': queryUseCases, 'hourly-heatmap': queryHourlyHeatmap,
  'latency-chart': queryLatencyPercentiles, 'cost-per-request': queryCostPerRequest,
  'org-hierarchy': queryOrgHierarchy,
};

export default function WidgetGrid({ activeWidgets, role }) {
  if (!activeWidgets || activeWidgets.length === 0) {
    return (
      <div className="widget-grid-empty">
        <div className="empty-icon">◈</div>
        <h3>No widgets active</h3>
        <p>Ask a question in the chat panel to visualize your Claude API usage data.</p>
      </div>
    );
  }
  return (
    <div className="widget-grid">
      {activeWidgets.map((w, i) => (
        <WidgetSlot
          key={`${w.widgetId}-${i}`}
          widget={w}
          role={role}
          style={w.config?.span === 'full' ? { gridColumn: '1 / -1' } : undefined}
        />
      ))}
    </div>
  );
}

function WidgetSlot({ widget, role, style }) {
  const [data, setData] = useState(undefined);
  const [error, setError] = useState(null);

  useEffect(() => {
    setData(undefined);
    setError(null);
    const fetcher = fetchers[widget.widgetId];
    if (fetcher) {
      fetcher({ role, ...widget.config }).then(setData).catch(err => setError(err.message));
    }
  }, [widget.widgetId, role]);

  const Comp = widgetComponents[widget.widgetId];
  if (!Comp) return <div className="widget-empty" style={style}>Unknown widget: {widget.widgetId}</div>;
  if (error) return <div className="widget-empty" style={style}>Error: {error}</div>;

  return (
    <Suspense fallback={<div className="widget-skeleton" style={style} />}>
      {data !== undefined ? <Comp data={data} title={widget.title} role={role} style={style} {...widget.config} /> : <div className="widget-skeleton" style={style} />}
    </Suspense>
  );
}
