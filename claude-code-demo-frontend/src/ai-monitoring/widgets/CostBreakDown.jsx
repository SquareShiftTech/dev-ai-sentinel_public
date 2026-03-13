import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function CostBreakdown({ data, title = 'Cost by Team & Model' }) {
  if (!data?.length) return <div className="widget-empty">No cost data</div>;
  return (
    <div className="widget-card">
      <h4 className="widget-title">{title}</h4>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={data} margin={{ top: 4, right: 8, bottom: 4, left: 8 }}>
          <XAxis dataKey="team" stroke="#4a5a80" fontSize={11} />
          <YAxis tickFormatter={v => '$' + v} stroke="#4a5a80" fontSize={11} />
          <Tooltip formatter={v => ['$' + v, '']} contentStyle={{ background: '#111a2e', border: '1px solid #1a2744', borderRadius: 8 }} labelStyle={{ color: '#e8edf5' }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar dataKey="opus_4" stackId="a" fill="#a78bfa" name="Opus 4" />
          <Bar dataKey="sonnet_4" stackId="a" fill="#22d3ee" name="Sonnet 4" />
          <Bar dataKey="haiku_4_5" stackId="a" fill="#34d399" name="Haiku 4.5" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
