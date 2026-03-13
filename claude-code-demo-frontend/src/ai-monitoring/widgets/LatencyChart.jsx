import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';

export default function LatencyChart({ data, title = 'Latency Percentiles' }) {
  if (!data?.length) return <div className="widget-empty">No latency data</div>;
  return (
    <div className="widget-card">
      <h4 className="widget-title">{title}</h4>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1a2744" vertical={false} />
          <XAxis dataKey="date" stroke="#4a5a80" fontSize={11} />
          <YAxis stroke="#4a5a80" fontSize={11} width={48} tickFormatter={v => `${v}ms`} />
          <Tooltip formatter={(v, name) => [`${v}ms`, name]} contentStyle={{ background: '#111a2e', border: '1px solid #1a2744', borderRadius: 8 }} labelStyle={{ color: '#e8edf5' }} />
          <Legend wrapperStyle={{ fontSize: 11 }} formatter={name => <span style={{ color: 'var(--dim)' }}>{name}</span>} />
          <Line type="monotone" dataKey="p50" name="p50" stroke="#34d399" strokeWidth={2} dot={false} activeDot={{ r: 4, fill: '#34d399' }} />
          <Line type="monotone" dataKey="p90" name="p90" stroke="#fbbf24" strokeWidth={2} dot={false} activeDot={{ r: 4, fill: '#fbbf24' }} />
          <Line type="monotone" dataKey="p99" name="p99" stroke="#fb7185" strokeWidth={2} strokeDasharray="5 3" dot={false} activeDot={{ r: 4, fill: '#fb7185' }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
