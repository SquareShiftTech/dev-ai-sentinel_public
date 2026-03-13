import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const METRIC_CONFIG = { requests: { color: '#22d3ee', label: 'Requests' }, cost: { color: '#fbbf24', label: 'Cost ($)' }, tokens: { color: '#a78bfa', label: 'Tokens' } };

export default function TrendChart({ data, metric = 'requests', title = 'Daily Trend' }) {
  if (!data?.length) return <div className="widget-empty">No trend data</div>;
  const { color, label } = METRIC_CONFIG[metric] || METRIC_CONFIG.requests;
  const gradientId = `grad-${metric}`;
  return (
    <div className="widget-card">
      <h4 className="widget-title">{title}</h4>
      <ResponsiveContainer width="100%" height={210}>
        <AreaChart data={data} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.3} />
              <stop offset="95%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1a2744" vertical={false} />
          <XAxis dataKey="date" stroke="#4a5a80" fontSize={11} />
          <YAxis stroke="#4a5a80" fontSize={11} width={48} />
          <Tooltip formatter={v => [metric === 'cost' ? '$' + v : v.toLocaleString(), label]} contentStyle={{ background: '#111a2e', border: '1px solid #1a2744', borderRadius: 8 }} labelStyle={{ color: '#e8edf5' }} />
          <Area type="monotone" dataKey={metric} stroke={color} strokeWidth={2} fill={`url(#${gradientId})`} dot={false} activeDot={{ r: 4, fill: color }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
