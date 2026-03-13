import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export default function AdoptionChart({ data, title = 'AI Adoption by Team' }) {
  if (!data?.length) return <div className="widget-empty">No adoption data</div>;
  return (
    <div className="widget-card">
      <h4 className="widget-title">{title}</h4>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data} layout="vertical" margin={{ left: 10, right: 20, top: 4, bottom: 4 }}>
          <XAxis type="number" domain={[0, 100]} tickFormatter={v => v + '%'} stroke="#4a5a80" fontSize={11} />
          <YAxis type="category" dataKey="team" width={70} stroke="#4a5a80" fontSize={11} />
          <Tooltip formatter={v => [v + '%', 'Adoption']} contentStyle={{ background: '#111a2e', border: '1px solid #1a2744', borderRadius: 8 }} labelStyle={{ color: '#e8edf5' }} />
          <Bar dataKey="rate" radius={[0, 6, 6, 0]}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.rate > 75 ? '#34d399' : d.rate > 50 ? '#fbbf24' : '#fb7185'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
