export default function TopUsersTable({ data, title = 'Top Users by Volume' }) {
  if (!data?.length) return <div className="widget-empty">No user data</div>;
  const maxRequests = Math.max(...data.map(u => u.requests));
  return (
    <div className="widget-card">
      <h4 className="widget-title">{title}</h4>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['#', 'User', 'Requests', 'Cost', 'Avg Latency'].map(h => (
                <th key={h} style={{ padding: '6px 10px', textAlign: h === '#' ? 'center' : h === 'Requests' ? 'left' : 'right', color: 'var(--dim)', fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((u, i) => (
              <tr key={u.user} style={{ background: i % 2 === 0 ? 'var(--panel)' : 'var(--card)', transition: 'background 0.15s' }}>
                <td style={{ padding: '7px 10px', textAlign: 'center', color: 'var(--muted)', fontWeight: 700 }}>{i + 1}</td>
                <td style={{ padding: '7px 10px', color: 'var(--text)', fontWeight: 500 }}>{u.user}</td>
                <td style={{ padding: '7px 10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ height: 6, width: Math.round((u.requests / maxRequests) * 80), background: 'var(--cyan)', borderRadius: 3, minWidth: 4 }} />
                    <span style={{ color: 'var(--cyan)', fontWeight: 600 }}>{u.requests.toLocaleString()}</span>
                  </div>
                </td>
                <td style={{ padding: '7px 10px', textAlign: 'right', color: 'var(--amber)', fontWeight: 600 }}>${typeof u.cost === 'number' ? u.cost.toFixed(2) : u.cost}</td>
                <td style={{ padding: '7px 10px', textAlign: 'right', color: 'var(--violet)' }}>{u.latency}ms</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
