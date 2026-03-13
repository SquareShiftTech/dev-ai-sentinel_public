import { useState } from 'react';
import { useAIMonitoring, TAB_TITLES } from '@/contexts/AIMonitoringContext';
import ChatPanel from './ChatPanel.jsx';
import WidgetGrid from './WidgetGrid.jsx';
import { useMultilingualChat } from './hooks/useMultilingualChat';

const DEFAULT_WIDGETS = {
  cxo: [
    { widgetId: 'kpi-cards', title: 'Executive Summary', config: { span: 'full' } },
    { widgetId: 'adoption-chart', title: 'Org-Wide Adoption', config: {} },
    { widgetId: 'trend-chart', title: 'Cost Trend', config: { metric: 'cost' } },
    { widgetId: 'cost-per-request', title: 'Cost Efficiency', config: {} },
    { widgetId: 'usecase-breakdown', title: 'AI Use Cases', config: {} },
    { widgetId: 'hourly-heatmap', title: 'Activity Heatmap', config: {} },
    { widgetId: 'model-pie', title: 'Model Distribution', config: {} },
  ],
  'eng-lead': [
    { widgetId: 'cost-breakdown', title: 'Cost by Team & Model', config: {} },
    { widgetId: 'model-pie', title: 'Model Usage Split', config: {} },
    { widgetId: 'error-trend', title: 'Error Trends', config: {} },
    { widgetId: 'latency-chart', title: 'Latency Percentiles', config: {} },
    { widgetId: 'top-users', title: 'Top Users by Volume', config: {} },
    { widgetId: 'usecase-breakdown', title: 'Usage by Purpose', config: {} },
    { widgetId: 'trend-chart', title: 'Daily Request Volume', config: { metric: 'requests' } },
  ],
  'team-lead': [
    { widgetId: 'adoption-chart', title: 'Team Adoption', config: {} },
    { widgetId: 'trend-chart', title: 'Daily Requests', config: { metric: 'requests' } },
    { widgetId: 'top-users', title: 'Team Members Activity', config: {} },
    { widgetId: 'cost-breakdown', title: 'Team Cost Breakdown', config: {} },
    { widgetId: 'error-trend', title: 'Team Error Rates', config: {} },
    { widgetId: 'latency-chart', title: 'Team Latency', config: {} },
  ],
  engineer: [
    { widgetId: 'kpi-cards', title: 'My Stats', config: { span: 'full' } },
    { widgetId: 'trend-chart', title: 'My Usage Trend', config: { metric: 'requests' } },
    { widgetId: 'model-pie', title: 'My Model Usage', config: {} },
    { widgetId: 'latency-chart', title: 'My Latency Trend', config: {} },
    { widgetId: 'cost-per-request', title: 'My Cost Efficiency', config: {} },
  ],
};

export default function Dashboard() {
  const ai = useAIMonitoring();
  const viewerRole = ai?.viewerRole ?? 'cxo';
  const activeTab = ai?.activeTab ?? 'cxo';
  const { applyCommand } = useMultilingualChat();

  const [widgetLayouts, setWidgetLayouts] = useState(() => {
    try {
      const saved = localStorage.getItem('claude-demo-layouts');
      return saved ? JSON.parse(saved) : { ...DEFAULT_WIDGETS };
    } catch {
      return { ...DEFAULT_WIDGETS };
    }
  });

  function handleDashboardCommand(command) {
    applyCommand(command, setWidgetLayouts, activeTab);
  }

  return (
    <div className="app">
      <main className="app-main">
        <section className="dashboard dashboard-left">
          <div style={{ padding: '8px 16px 0', fontSize: 11, color: 'var(--muted)', fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase' }}>
            {TAB_TITLES[activeTab]}
          </div>
          <WidgetGrid
            activeWidgets={widgetLayouts[activeTab] ?? DEFAULT_WIDGETS[activeTab] ?? []}
            role={viewerRole}
          />
        </section>
        <aside className="chat-sidebar chat-sidebar-right">
          <ChatPanel key={viewerRole} role={viewerRole} activeTab={activeTab} onDashboardCommand={handleDashboardCommand} />
        </aside>
      </main>
    </div>
  );
}
