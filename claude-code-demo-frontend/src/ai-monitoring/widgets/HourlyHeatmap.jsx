const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

function formatHour(h) {
  if (h === 0) return '12am';
  if (h === 12) return '12pm';
  return h < 12 ? `${h}am` : `${h - 12}pm`;
}

export default function HourlyHeatmap({ data, title = 'Activity Heatmap' }) {
  if (!data?.length) return <div className="widget-empty">No heatmap data</div>;
  const maxValue = Math.max(...data.flatMap(row => DAY_KEYS.map(d => row[d] ?? 0)));
  return (
    <div className="widget-card">
      <h4 className="widget-title">{title}</h4>
      <div style={{ display: 'grid', gridTemplateColumns: '36px repeat(7, 1fr)', gap: 2, marginBottom: 4 }}>
        <div />
        {DAYS.map(d => (
          <div key={d} style={{ textAlign: 'center', fontSize: 10, color: 'var(--dim)', fontWeight: 600, paddingBottom: 2 }}>{d}</div>
        ))}
      </div>
      <div style={{ overflowY: 'auto', maxHeight: 260 }}>
        {data.map(row => (
          <div key={row.hour} style={{ display: 'grid', gridTemplateColumns: '36px repeat(7, 1fr)', gap: 2, marginBottom: 2 }}>
            <div style={{ fontSize: 10, color: 'var(--muted)', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 6 }}>
              {row.hour % 3 === 0 ? formatHour(row.hour) : ''}
            </div>
            {DAY_KEYS.map(d => {
              const val = row[d] ?? 0;
              const opacity = maxValue > 0 ? val / maxValue : 0;
              return (
                <div
                  key={d}
                  title={`${formatHour(row.hour)} ${DAYS[DAY_KEYS.indexOf(d)]}: ${val} requests`}
                  style={{ height: 10, borderRadius: 2, background: `rgba(34, 211, 238, ${Math.max(0.04, opacity)})`, border: '1px solid rgba(34, 211, 238, 0.08)', cursor: 'default' }}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, justifyContent: 'flex-end' }}>
        <span style={{ fontSize: 10, color: 'var(--muted)' }}>Low</span>
        {[0.1, 0.3, 0.5, 0.7, 0.9].map(op => (
          <div key={op} style={{ width: 16, height: 10, borderRadius: 2, background: `rgba(34, 211, 238, ${op})` }} />
        ))}
        <span style={{ fontSize: 10, color: 'var(--muted)' }}>High</span>
      </div>
    </div>
  );
}
