import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from 'recharts';

export default function CostPerRequest({ data, title = 'Cost Efficiency' }) {
  if (!data?.length) return <div className="widget-empty">No cost efficiency data</div>;
  const avg = data.reduce((s, d) => s + d.costPerRequest, 0) / data.length;
  return (
    <div className="widget-card">
      <h4 className="widget-title">{title}</h4>
      <ResponsiveContainer width="100%" height={210}>
        <AreaChart data={data} margin={{ top: 4, right: 8, bottom: 4, left: 8 }}>
          <defs>
            <linearGradient id="grad-cpr" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#fbbf24" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#fbbf24" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1a2744" vertical={false} />
          <XAxis dataKey="date" stroke="#4a5a80" fontSize={11} />
          <YAxis stroke="#4a5a80" fontSize={11} width={56} tickFormatter={v => `$${v.toFixed(3)}`} />
          <Tooltip formatter={v => [`$${v.toFixed(4)}`, 'Cost / Request']} contentStyle={{ background: '#111a2e', border: '1px solid #1a2744', borderRadius: 8 }} labelStyle={{ color: '#e8edf5' }} />
          <ReferenceLine y={avg} stroke="#fbbf24" strokeDasharray="4 2" strokeOpacity={0.5} label={{ value: `avg $${avg.toFixed(4)}`, fill: '#fbbf24', fontSize: 10, position: 'insideTopRight' }} />
          <Area type="monotone" dataKey="costPerRequest" stroke="#fbbf24" strokeWidth={2} fill="url(#grad-cpr)" dot={false} activeDot={{ r: 4, fill: '#fbbf24' }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
