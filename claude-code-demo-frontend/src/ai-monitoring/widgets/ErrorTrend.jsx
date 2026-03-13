import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';

const COLORS = { rate_limit: '#fb7185', context_length: '#fbbf24', server_error: '#a78bfa', timeout: '#22d3ee', auth_error: '#f97316' };
const LABELS = { rate_limit: 'Rate Limit', context_length: 'Context Length', server_error: 'Server Error', timeout: 'Timeout', auth_error: 'Auth Error' };

export default function ErrorTrend({ data, title = 'Error Trends' }) {
  if (!data?.length) return <div className="widget-empty">No error data</div>;
  return (
    <div className="widget-card">
      <h4 className="widget-title">{title}</h4>
      <ResponsiveContainer width="100%" height={230}>
        <AreaChart data={data} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
          <defs>
            {Object.entries(COLORS).map(([key, color]) => (
              <linearGradient key={key} id={`grad-err-${key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                <stop offset="95%" stopColor={color} stopOpacity={0.02} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1a2744" vertical={false} />
          <XAxis dataKey="date" stroke="#4a5a80" fontSize={11} />
          <YAxis stroke="#4a5a80" fontSize={11} width={32} />
          <Tooltip contentStyle={{ background: '#111a2e', border: '1px solid #1a2744', borderRadius: 8 }} labelStyle={{ color: '#e8edf5' }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {Object.entries(COLORS).map(([key, color]) => (
            <Area key={key} type="monotone" dataKey={key} name={LABELS[key]} stackId="1" stroke={color} strokeWidth={1.5} fill={`url(#grad-err-${key})`} dot={false} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
