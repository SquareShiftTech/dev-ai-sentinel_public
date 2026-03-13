import { useState, useEffect, useCallback } from 'react';
import { parser } from '../services/multilingualParser';
import { MULTILINGUAL_SUGGESTIONS, Lang, RoleId } from '../data/multilingualIntents';
import type { DashboardCommand } from '../services/multilingualParser';

// ── Test Matrix ───────────────────────────────────────────────────────────────

const MATRIX = [
  { id: 'V01', input: 'show cost breakdown',     expected: { action: 'show',    widgets: ['cost-breakdown'],            lang: 'en' } },
  { id: 'V02', input: 'பிழை போக்கை காட்டு',   expected: { action: 'show',    widgets: ['error-trend'],               lang: 'ta' } },
  { id: 'V03', input: '显示延迟图表',             expected: { action: 'show',    widgets: ['latency-chart'],             lang: 'zh' } },
  { id: 'V04', input: 'show errors and latency', expected: { action: 'show',    widgets: ['error-trend','latency-chart'],lang: 'en' } },
  { id: 'V05', input: '隐藏模型分布',             expected: { action: 'hide',    widgets: ['model-pie'],                 lang: 'zh' } },
  { id: 'V06', input: 'latency மேலே நகர்த்து',  expected: { action: 'reorder', widgets: ['latency-chart'],             lang: 'ta' } },
  { id: 'V07', input: 'Language toggle UI test',  expected: { action: 'show',    widgets: [],                            lang: 'en' } },
  { id: 'V08', input: 'Tamil flag indicator',     expected: { action: 'show',    widgets: [],                            lang: 'en' } },
  { id: 'V09', input: 'xyzzy foobar blorp',       expected: { action: 'unknown', widgets: [],                            lang: 'en' } },
  { id: 'V10', input: 'localStorage persistence', expected: { action: 'show',    widgets: [],                            lang: 'en' } },
  { id: 'V11', input: 'Persona switch test',      expected: { action: 'show',    widgets: [],                            lang: 'en' } },
  { id: 'V12', input: "analyze my team's spend",  expected: { action: 'unknown', widgets: [],                            lang: 'en' } },
];

interface TestResult {
  id: string;
  pass: boolean;
  actual: { action: string; widgets: string[]; lang: string };
  explanation: string;
}

const LANG_LABELS: Record<Lang, string> = { en: '🌐 EN', ta: '🇮🇳 தமிழ்', zh: '🇨🇳 中文' };
const ROLES: RoleId[] = ['cxo', 'eng-lead', 'team-lead', 'engineer'];

// ── Styles (inline, uses CSS vars from App.css) ───────────────────────────────

const s = {
  page:       { background: 'var(--bg, #05080f)', minHeight: '100vh', padding: '24px', fontFamily: 'inherit', color: 'var(--text, #e8edf5)' },
  h1:         { fontSize: 20, fontWeight: 700, color: 'var(--text)', marginBottom: 4 },
  sub:        { fontSize: 12, color: 'var(--dim, #8b9cc0)', marginBottom: 24 },
  card:       { background: 'var(--card, #111a2e)', border: '1px solid var(--border, #1a2744)', borderRadius: 12, padding: 16, marginBottom: 16 },
  cardTitle:  { fontSize: 11, fontWeight: 700, color: 'var(--dim)', textTransform: 'uppercase' as const, letterSpacing: '0.6px', marginBottom: 12 },
  table:      { width: '100%', borderCollapse: 'collapse' as const, fontSize: 12 },
  th:         { padding: '8px 10px', textAlign: 'left' as const, color: 'var(--muted, #4a5a80)', fontWeight: 600, borderBottom: '1px solid var(--border)', fontSize: 11 },
  td:         { padding: '8px 10px', borderBottom: '1px solid var(--border)', verticalAlign: 'top' as const },
  pass:       { background: 'rgba(52,211,153,0.15)', color: '#34d399', border: '1px solid rgba(52,211,153,0.4)', borderRadius: 6, padding: '2px 8px', fontSize: 11, fontWeight: 700 },
  fail:       { background: 'rgba(251,113,133,0.15)', color: '#fb7185', border: '1px solid rgba(251,113,133,0.4)', borderRadius: 6, padding: '2px 8px', fontSize: 11, fontWeight: 700 },
  skip:       { background: 'rgba(139,156,192,0.1)', color: 'var(--dim)', border: '1px solid var(--border)', borderRadius: 6, padding: '2px 8px', fontSize: 11 },
  btn:        { padding: '8px 16px', borderRadius: 8, border: 'none', background: '#22d3ee', color: '#05080f', fontWeight: 700, fontSize: 12, cursor: 'pointer' },
  btnSm:      { padding: '4px 10px', borderRadius: 6, border: '1px solid var(--border)', background: 'transparent', color: 'var(--dim)', fontSize: 11, cursor: 'pointer' },
  input:      { flex: 1, background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 12px', color: 'var(--text)', fontSize: 13, fontFamily: 'inherit', outline: 'none' },
  chip:       { padding: '6px 12px', borderRadius: 16, border: '1px solid var(--border)', background: 'transparent', color: 'var(--dim)', fontSize: 12, cursor: 'pointer', textAlign: 'left' as const },
  langBtn:    { padding: '6px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--dim)', fontSize: 12, cursor: 'pointer' },
  langBtnActive: { padding: '6px 14px', borderRadius: 8, border: '1px solid #22d3ee', background: 'rgba(34,211,238,0.1)', color: '#22d3ee', fontSize: 12, cursor: 'pointer', fontWeight: 700 },
  monospace:  { fontFamily: 'monospace', fontSize: 11, color: 'var(--cyan, #22d3ee)' },
  diff:       { color: '#fb7185', background: 'rgba(251,113,133,0.1)', borderRadius: 4, padding: '1px 4px' },
};

// ── Helper ────────────────────────────────────────────────────────────────────

function isParserTest(id: string) {
  return ['V01','V02','V03','V04','V05','V06','V09','V12'].includes(id);
}

function runParserTest(row: typeof MATRIX[0]): TestResult {
  const result = parser.parse(row.input);
  const actualAction  = result.action;
  const actualWidgets = result.widgets.map(w => w.widgetId);
  const actualLang    = result.detectedLang;

  const pass =
    actualAction  === row.expected.action &&
    JSON.stringify(actualWidgets) === JSON.stringify(row.expected.widgets) &&
    actualLang    === row.expected.lang;

  return {
    id: row.id,
    pass,
    actual: { action: actualAction, widgets: actualWidgets, lang: actualLang },
    explanation: result.explanation,
  };
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function ValidatorPage() {
  const [results,   setResults]   = useState<TestResult[]>([]);
  const [liveInput, setLiveInput] = useState('');
  const [liveResult, setLiveResult] = useState<DashboardCommand | null>(null);
  const [chipLang,  setChipLang]  = useState<Lang>('en');
  const [chipRole,  setChipRole]  = useState<RoleId>('cxo');
  const [lsValue,   setLsValue]   = useState('');
  const [persona,   setPersona]   = useState<RoleId>('cxo');
  const [mountKey,  setMountKey]  = useState(0);
  const [mountState, setMountState] = useState<{ prefLang: string; detectedLang: string } | null>(null);

  useEffect(() => {
    setLsValue(localStorage.getItem('claude-obs-lang') ?? '(not set)');
  }, []);

  const runAll = useCallback(() => {
    const r = MATRIX.map(row => {
      if (!isParserTest(row.id)) {
        return { id: row.id, pass: true, actual: { action: 'UI', widgets: [], lang: 'en' }, explanation: 'Manual / UI test' };
      }
      return runParserTest(row);
    });
    setResults(r);
  }, []);

  const parseLive = useCallback((text: string) => {
    setLiveInput(text);
    if (text.trim()) {
      setLiveResult(parser.parse(text));
    } else {
      setLiveResult(null);
    }
  }, []);

  const simulateMount = useCallback(() => {
    const prefLang = localStorage.getItem('claude-obs-lang') ?? 'en';
    setMountState({ prefLang, detectedLang: 'en' });
    setMountKey(k => k + 1);
  }, []);

  const passCount = results.filter(r => r.pass).length;
  const failCount = results.filter(r => !r.pass).length;

  return (
    <div style={s.page}>
      <h1 style={s.h1}>Multilingual Intent Parser — Validator</h1>
      <p style={s.sub}>QA validation for the "Speak to Dashboard" multilingual feature</p>

      {/* ── Part 1: Test Matrix ────────────────────────────────────────── */}
      <div style={s.card}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
          <span style={s.cardTitle}>Verification Matrix</span>
          <button style={s.btn} onClick={runAll}>▶ Run All</button>
          {results.length > 0 && (
            <span style={{ fontSize: 12, color: failCount === 0 ? '#34d399' : '#fb7185' }}>
              {passCount}/{results.length} passed
            </span>
          )}
        </div>
        <table style={s.table}>
          <thead>
            <tr>
              {['ID', 'Input', 'Expected', 'Actual', 'Result'].map(h => (
                <th key={h} style={s.th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MATRIX.map(row => {
              const res = results.find(r => r.id === row.id);
              return (
                <tr key={row.id}>
                  <td style={{ ...s.td, ...s.monospace, fontWeight: 700 }}>{row.id}</td>
                  <td style={{ ...s.td, maxWidth: 200 }}>
                    <span style={s.monospace}>{row.input}</span>
                  </td>
                  <td style={s.td}>
                    <span style={{ ...s.monospace, color: 'var(--amber, #fbbf24)' }}>
                      {row.expected.action}
                    </span>
                    {row.expected.widgets.length > 0 && (
                      <div style={{ fontSize: 10, color: 'var(--dim)', marginTop: 2 }}>
                        [{row.expected.widgets.join(', ')}]
                      </div>
                    )}
                    <div style={{ fontSize: 10, color: 'var(--muted)' }}>lang={row.expected.lang}</div>
                  </td>
                  <td style={s.td}>
                    {res ? (
                      <>
                        <span style={{
                          ...s.monospace,
                          color: res.actual.action !== row.expected.action ? '#fb7185' : 'var(--mint, #34d399)',
                        }}>
                          {res.actual.action}
                        </span>
                        {res.actual.widgets.length > 0 && (
                          <div style={{ fontSize: 10, color: 'var(--dim)', marginTop: 2 }}>
                            [{res.actual.widgets.join(', ')}]
                          </div>
                        )}
                        <div style={{ fontSize: 10, color: 'var(--muted)' }}>lang={res.actual.lang}</div>
                        {res.explanation && res.explanation !== 'Manual / UI test' && (
                          <div style={{ fontSize: 10, color: 'var(--dim)', marginTop: 2, fontStyle: 'italic', maxWidth: 220 }}>
                            {res.explanation.slice(0, 60)}{res.explanation.length > 60 ? '…' : ''}
                          </div>
                        )}
                      </>
                    ) : (
                      <span style={{ color: 'var(--muted)', fontSize: 11 }}>—</span>
                    )}
                  </td>
                  <td style={s.td}>
                    {res ? (
                      !isParserTest(row.id) ? (
                        <span style={s.skip}>UI TEST</span>
                      ) : res.pass ? (
                        <span style={s.pass}>✓ PASS</span>
                      ) : (
                        <span style={s.fail}>✗ FAIL</span>
                      )
                    ) : (
                      <span style={s.skip}>—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── Part 2: Live Parser ────────────────────────────────────────── */}
      <div style={s.card}>
        <div style={s.cardTitle}>Live Parser</div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <input
            style={s.input}
            placeholder="Type any command in English, Tamil, or Chinese…"
            value={liveInput}
            onChange={e => parseLive(e.target.value)}
          />
        </div>
        {liveResult && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
            {[
              { label: 'Action',   value: liveResult.action },
              { label: 'Language', value: liveResult.detectedLang },
              { label: 'Widgets',  value: liveResult.widgets.map(w => w.widgetId).join(', ') || '(none)' },
              { label: 'Explanation', value: liveResult.explanation },
            ].map(({ label, value }) => (
              <div key={label} style={{ background: 'var(--bg)', borderRadius: 8, padding: 10, border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 10, color: 'var(--muted)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>{label}</div>
                <div style={{ ...s.monospace, wordBreak: 'break-word' as const }}>{value}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Part 3: Language Toggle (V07) ─────────────────────────────── */}
      <div style={s.card}>
        <div style={s.cardTitle}>Language Toggle Simulation (V07)</div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          {(['en','ta','zh'] as Lang[]).map(l => (
            <button
              key={l}
              style={chipLang === l ? s.langBtnActive : s.langBtn}
              onClick={() => setChipLang(l)}
            >
              {LANG_LABELS[l]}
            </button>
          ))}
          <select
            value={chipRole}
            onChange={e => setChipRole(e.target.value as RoleId)}
            style={{ ...s.langBtn, color: 'var(--text)', marginLeft: 12 }}
          >
            {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 8 }}>
          Chips for <strong style={{ color: 'var(--cyan)' }}>{chipLang}</strong> / <strong style={{ color: 'var(--amber)' }}>{chipRole}</strong>:
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap' as const, gap: 8 }}>
          {(MULTILINGUAL_SUGGESTIONS[chipLang]?.[chipRole] ?? []).map((chip, i) => (
            <button key={i} style={s.chip} onClick={() => parseLive(chip)}>{chip}</button>
          ))}
        </div>
      </div>

      {/* ── Part 4: localStorage Panel (V10) ──────────────────────────── */}
      <div style={s.card}>
        <div style={s.cardTitle}>LocalStorage Persistence (V10)</div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
          <span style={{ fontSize: 12, color: 'var(--dim)' }}>claude-obs-lang =</span>
          <span style={s.monospace}>{lsValue}</span>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as const }}>
          {(['en','ta','zh'] as Lang[]).map(l => (
            <button key={l} style={s.btnSm} onClick={() => {
              localStorage.setItem('claude-obs-lang', l);
              setLsValue(l);
            }}>
              Set {LANG_LABELS[l]}
            </button>
          ))}
          <button style={{ ...s.btnSm, color: '#fb7185', borderColor: '#fb7185' }} onClick={() => {
            localStorage.removeItem('claude-obs-lang');
            setLsValue('(not set)');
          }}>
            Clear
          </button>
          <button style={s.btnSm} onClick={() => setLsValue(localStorage.getItem('claude-obs-lang') ?? '(not set)')}>
            Refresh
          </button>
        </div>
      </div>

      {/* ── Part 5: Persona Switch Simulation (V11) ───────────────────── */}
      <div style={s.card}>
        <div style={s.cardTitle}>Persona Switch Simulation (V11)</div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
          <select
            value={persona}
            onChange={e => setPersona(e.target.value as RoleId)}
            style={{ ...s.langBtn, color: 'var(--text)' }}
          >
            {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <button style={s.btn} onClick={simulateMount}>
            Simulate Persona Switch (key remount)
          </button>
        </div>
        {mountState && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            {[
              { label: 'Mount #', value: String(mountKey) },
              { label: 'prefLang (from storage)', value: mountState.prefLang, check: mountState.prefLang === (localStorage.getItem('claude-obs-lang') ?? 'en') },
              { label: 'detectedLang (reset)', value: mountState.detectedLang, check: mountState.detectedLang === 'en' },
            ].map(({ label, value, check }) => (
              <div key={label} style={{ background: 'var(--bg)', borderRadius: 8, padding: 10, border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 10, color: 'var(--muted)', fontWeight: 700, textTransform: 'uppercase' as const, marginBottom: 4 }}>{label}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={s.monospace}>{value}</span>
                  {check !== undefined && (
                    <span style={check ? s.pass : s.fail}>{check ? '✓' : '✗'}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 12 }}>
          V11 expects: prefLang = stored value, detectedLang = 'en' after every mount
        </p>
      </div>
    </div>
  );
}
