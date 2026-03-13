export default function KPICards({ data, title = 'KPI Summary' }) {
  if (!data) return <div className="widget-empty">No data</div>;
  const kpis = [
    { label: 'Total Requests', value: data.totalRequests?.toLocaleString() ?? '—', icon: '📡', color: '#22d3ee' },
    { label: 'Total Cost', value: '$' + (data.totalCost?.toLocaleString() ?? '—'), icon: '💰', color: '#fbbf24' },
    { label: 'Adoption Rate', value: (data.adoptionRate ?? '—') + '%', icon: '📈', color: '#34d399' },
    { label: 'Avg Latency', value: (data.avgLatency ?? '—') + 'ms', icon: '⚡', color: '#a78bfa' },
  ];
  return (
    <div className="widget-card" style={{ gridColumn: '1 / -1' }}>
      <h4 className="widget-title">{title}</h4>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
        {kpis.map((k, i) => (
          <div key={i} style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 10, padding: '16px 12px', textAlign: 'center' }}>
            <div style={{ fontSize: 22, marginBottom: 6 }}>{k.icon}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: k.color, letterSpacing: '-0.5px' }}>{k.value}</div>
            <div style={{ fontSize: 11, color: '#8b9cc0', marginTop: 4 }}>{k.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
