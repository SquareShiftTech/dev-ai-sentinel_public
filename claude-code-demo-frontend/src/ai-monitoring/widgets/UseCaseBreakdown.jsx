import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';

function formatLabel(raw) {
  return raw.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

export default function UseCaseBreakdown({ data, title = 'AI Use Cases' }) {
  if (!data?.length) return <div className="widget-empty">No use-case data</div>;
  const sorted = [...data].sort((a, b) => b.requests - a.requests);
  const formatted = sorted.map(d => ({ ...d, useCase: formatLabel(d.useCase) }));
  return (
    <div className="widget-card">
      <h4 className="widget-title">{title}</h4>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={formatted} layout="vertical" margin={{ left: 10, right: 20, top: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1a2744" horizontal={false} />
          <XAxis type="number" stroke="#4a5a80" fontSize={11} />
          <YAxis type="category" dataKey="useCase" width={110} stroke="#4a5a80" fontSize={11} />
          <Tooltip formatter={(v, name) => [v.toLocaleString(), name === 'requests' ? 'Requests' : 'Tokens']} contentStyle={{ background: '#111a2e', border: '1px solid #1a2744', borderRadius: 8 }} labelStyle={{ color: '#e8edf5' }} />
          <Bar dataKey="requests" name="Requests" radius={[0, 6, 6, 0]}>
            {formatted.map((_, i) => (
              <Cell key={i} fill="#22d3ee" fillOpacity={1 - i * 0.08} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
