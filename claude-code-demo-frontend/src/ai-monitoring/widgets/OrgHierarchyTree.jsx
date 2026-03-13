import { useState } from 'react';

const MOCK_ORG = {
  id: 'acme', name: 'Acme Corp', type: 'organization',
  metrics: { requests: 6840, cost: 412.50, avgLatency: 1180 },
  children: [
    {
      id: 'Platform', name: 'Platform', type: 'team',
      metrics: { requests: 1240, cost: 89.20, avgLatency: 1050 },
      children: [
        { id: 'u01', name: 'Alice Chen', type: 'user', metrics: { requests: 312, cost: 24.10, avgLatency: 980 }, children: [] },
        { id: 'u02', name: 'Bob Kim', type: 'user', metrics: { requests: 287, cost: 19.80, avgLatency: 1020 }, children: [] },
        { id: 'u03', name: 'Carol Lee', type: 'user', metrics: { requests: 245, cost: 17.50, avgLatency: 1100 }, children: [] },
        { id: 'u04', name: 'Dan Park', type: 'user', metrics: { requests: 231, cost: 15.40, avgLatency: 1080 }, children: [] },
        { id: 'u05', name: 'Eva Nguyen', type: 'user', metrics: { requests: 165, cost: 12.40, avgLatency: 1050 }, children: [] },
      ],
    },
    {
      id: 'Backend', name: 'Backend', type: 'team',
      metrics: { requests: 1380, cost: 102.60, avgLatency: 1220 },
      children: [
        { id: 'u06', name: 'Frank Wu', type: 'user', metrics: { requests: 342, cost: 28.40, avgLatency: 1180 }, children: [] },
        { id: 'u07', name: 'Grace Patel', type: 'user', metrics: { requests: 308, cost: 24.10, avgLatency: 1250 }, children: [] },
        { id: 'u08', name: 'Henry Liu', type: 'user', metrics: { requests: 278, cost: 20.30, avgLatency: 1200 }, children: [] },
        { id: 'u09', name: 'Iris Tanaka', type: 'user', metrics: { requests: 256, cost: 17.80, avgLatency: 1240 }, children: [] },
        { id: 'u10', name: 'Jake Morris', type: 'user', metrics: { requests: 196, cost: 12.00, avgLatency: 1230 }, children: [] },
      ],
    },
    {
      id: 'Frontend', name: 'Frontend', type: 'team',
      metrics: { requests: 980, cost: 62.30, avgLatency: 1090 },
      children: [
        { id: 'u11', name: 'Karen Scott', type: 'user', metrics: { requests: 248, cost: 16.20, avgLatency: 1040 }, children: [] },
        { id: 'u12', name: 'Leo Brown', type: 'user', metrics: { requests: 224, cost: 14.60, avgLatency: 1120 }, children: [] },
        { id: 'u13', name: 'Mia Davis', type: 'user', metrics: { requests: 198, cost: 12.10, avgLatency: 1060 }, children: [] },
        { id: 'u14', name: 'Nick White', type: 'user', metrics: { requests: 182, cost: 10.80, avgLatency: 1100 }, children: [] },
        { id: 'u15', name: 'Olivia Zhao', type: 'user', metrics: { requests: 128, cost: 8.60, avgLatency: 1140 }, children: [] },
      ],
    },
    {
      id: 'ML-AI', name: 'ML-AI', type: 'team',
      metrics: { requests: 1520, cost: 98.40, avgLatency: 1340 },
      children: [
        { id: 'u16', name: 'Paul Rivera', type: 'user', metrics: { requests: 412, cost: 31.20, avgLatency: 1280 }, children: [] },
        { id: 'u17', name: 'Quinn Adams', type: 'user', metrics: { requests: 368, cost: 24.80, avgLatency: 1380 }, children: [] },
        { id: 'u18', name: 'Rose Martinez', type: 'user', metrics: { requests: 312, cost: 20.10, avgLatency: 1320 }, children: [] },
        { id: 'u19', name: 'Sam Taylor', type: 'user', metrics: { requests: 248, cost: 14.20, avgLatency: 1400 }, children: [] },
        { id: 'u20', name: 'Tina Jackson', type: 'user', metrics: { requests: 180, cost: 8.10, avgLatency: 1360 }, children: [] },
      ],
    },
    {
      id: 'DevOps', name: 'DevOps', type: 'team',
      metrics: { requests: 860, cost: 34.80, avgLatency: 980 },
      children: [
        { id: 'u21', name: 'Uma Singh', type: 'user', metrics: { requests: 224, cost: 9.80, avgLatency: 940 }, children: [] },
        { id: 'u22', name: 'Victor Chen', type: 'user', metrics: { requests: 198, cost: 8.60, avgLatency: 1010 }, children: [] },
        { id: 'u23', name: 'Wendy Hall', type: 'user', metrics: { requests: 172, cost: 7.20, avgLatency: 960 }, children: [] },
        { id: 'u24', name: 'Xander Young', type: 'user', metrics: { requests: 148, cost: 5.40, avgLatency: 990 }, children: [] },
        { id: 'u25', name: 'Yasmin Clark', type: 'user', metrics: { requests: 118, cost: 3.80, avgLatency: 1020 }, children: [] },
      ],
    },
    {
      id: 'Mobile', name: 'Mobile', type: 'team',
      metrics: { requests: 860, cost: 25.20, avgLatency: 1060 },
      children: [
        { id: 'u26', name: 'Zoe Lewis', type: 'user', metrics: { requests: 214, cost: 6.80, avgLatency: 1020 }, children: [] },
        { id: 'u27', name: 'Aaron Walker', type: 'user', metrics: { requests: 196, cost: 5.90, avgLatency: 1080 }, children: [] },
        { id: 'u28', name: 'Beth Allen', type: 'user', metrics: { requests: 178, cost: 5.20, avgLatency: 1040 }, children: [] },
        { id: 'u29', name: 'Chad Harris', type: 'user', metrics: { requests: 152, cost: 4.20, avgLatency: 1100 }, children: [] },
        { id: 'u30', name: 'Diana King', type: 'user', metrics: { requests: 120, cost: 3.10, avgLatency: 1060 }, children: [] },
      ],
    },
  ],
};

const NODE_COLOR = {
  organization: 'var(--amber)',
  team: 'var(--cyan)',
  user: 'var(--violet)',
};

const NODE_ICON = { organization: '◈', team: '◆', user: '●' };

function formatCost(v) { return v >= 100 ? `$${v.toFixed(0)}` : `$${v.toFixed(2)}`; }
function formatReqs(v) { return v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v); }

function OrgNode({ node, depth = 0, searchText }) {
  const [expanded, setExpanded] = useState(depth < 1);
  const [selected, setSelected] = useState(false);

  const matches = !searchText || node.name.toLowerCase().includes(searchText.toLowerCase());
  const childMatches = node.children?.some(c =>
    !searchText || c.name.toLowerCase().includes(searchText.toLowerCase())
  );
  const visible = matches || childMatches;
  const dimmed = searchText && !matches;

  const hasChildren = node.children && node.children.length > 0;
  const color = NODE_COLOR[node.type] ?? 'var(--dim)';

  return (
    <div style={{ opacity: dimmed ? 0.35 : 1, transition: 'opacity 0.2s' }}>
      <div
        className="org-node-row"
        style={{ paddingLeft: `${depth * 20 + 8}px` }}
        onClick={() => {
          if (hasChildren) setExpanded(e => !e);
          setSelected(s => !s);
        }}
      >
        {hasChildren ? (
          <span className="org-expand-icon" style={{ color: 'var(--dim)' }}>
            {expanded ? '▾' : '▸'}
          </span>
        ) : (
          <span style={{ display: 'inline-block', width: 14 }} />
        )}
        <span className="org-node-icon" style={{ color }}>{NODE_ICON[node.type]}</span>
        <span className="org-node-name" style={{ color: selected ? color : 'var(--text)' }}>
          {node.name}
        </span>
        <span className="org-node-badges">
          <span className="org-badge" style={{ color: 'var(--cyan)' }}>{formatReqs(node.metrics.requests)} req</span>
          <span className="org-badge" style={{ color: 'var(--amber)' }}>{formatCost(node.metrics.cost)}</span>
          {node.metrics.avgLatency > 0 && (
            <span className="org-badge" style={{ color: 'var(--violet)' }}>{node.metrics.avgLatency}ms</span>
          )}
        </span>
      </div>

      {selected && (
        <div className="org-detail-panel" style={{ marginLeft: `${depth * 20 + 36}px` }}>
          <div className="org-detail-grid">
            <div><span className="org-detail-label">Requests</span><span className="org-detail-value" style={{ color: 'var(--cyan)' }}>{node.metrics.requests.toLocaleString()}</span></div>
            <div><span className="org-detail-label">Cost</span><span className="org-detail-value" style={{ color: 'var(--amber)' }}>${node.metrics.cost.toFixed(2)}</span></div>
            <div><span className="org-detail-label">Avg Latency</span><span className="org-detail-value" style={{ color: 'var(--violet)' }}>{node.metrics.avgLatency}ms</span></div>
          </div>
        </div>
      )}

      {expanded && hasChildren && (
        <div>
          {node.children.map(child => (
            <OrgNode key={child.id} node={child} depth={depth + 1} searchText={searchText} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function OrgHierarchyTree({ data, title = 'Org Hierarchy', style }) {
  const [search, setSearch] = useState('');
  const tree = data ?? MOCK_ORG;

  return (
    <div className="widget-card" style={style}>
      <div className="widget-header">
        <span className="widget-title">{title}</span>
        {!data && <span style={{ fontSize: 11, color: 'var(--dim)', marginLeft: 8 }}>(mock)</span>}
        <input
          className="org-search-input"
          placeholder="Search nodes…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>
      <div className="org-tree-scroll">
        <OrgNode node={tree} depth={0} searchText={search} />
      </div>
      <style>{`
        .org-node-row {
          display: flex; align-items: center; gap: 6px;
          padding-top: 5px; padding-bottom: 5px; padding-right: 12px;
          cursor: pointer; border-radius: 4px;
          transition: background 0.15s;
        }
        .org-node-row:hover { background: rgba(255,255,255,0.04); }
        .org-expand-icon { width: 14px; font-size: 11px; flex-shrink: 0; }
        .org-node-icon { font-size: 11px; flex-shrink: 0; }
        .org-node-name { font-size: 13px; flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .org-node-badges { display: flex; gap: 8px; flex-shrink: 0; }
        .org-badge { font-size: 11px; font-variant-numeric: tabular-nums; }
        .org-detail-panel {
          margin: 4px 12px 8px; padding: 8px 12px;
          background: rgba(255,255,255,0.03); border-radius: 6px;
          border-left: 2px solid var(--border);
        }
        .org-detail-grid { display: flex; gap: 24px; flex-wrap: wrap; }
        .org-detail-label { font-size: 11px; color: var(--dim); margin-right: 6px; }
        .org-detail-value { font-size: 13px; font-variant-numeric: tabular-nums; font-weight: 600; }
        .org-search-input {
          margin-left: auto; padding: 3px 8px; border-radius: 4px;
          background: var(--card); border: 1px solid var(--border);
          color: var(--text); font-size: 12px; outline: none; width: 160px;
        }
        .org-search-input::placeholder { color: var(--muted); }
        .org-tree-scroll { max-height: 420px; overflow-y: auto; padding: 4px 0; }
        .widget-header { display: flex; align-items: center; margin-bottom: 12px; gap: 8px; }
      `}</style>
    </div>
  );
}
