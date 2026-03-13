import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const COLORS = ['#a78bfa', '#22d3ee', '#34d399', '#fbbf24'];

export default function ModelPie({ data, title = 'Model Usage Split' }) {
  if (!data?.length) return <div className="widget-empty">No model data</div>;
  return (
    <div className="widget-card">
      <h4 className="widget-title">{title}</h4>
      <ResponsiveContainer width="100%" height={230}>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="45%" innerRadius={50} outerRadius={80} paddingAngle={3}>
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(v, name) => [v.toLocaleString(), name]} contentStyle={{ background: '#111a2e', border: '1px solid #1a2744', borderRadius: 8 }} />
          <Legend iconSize={10} wrapperStyle={{ fontSize: 11, color: '#8b9cc0' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
