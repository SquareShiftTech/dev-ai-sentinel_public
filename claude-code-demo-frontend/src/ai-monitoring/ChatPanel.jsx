import { useState, useRef, useEffect } from 'react';
import { parser } from './services/multilingualParser';
import { MULTILINGUAL_SUGGESTIONS } from './data/multilingualIntents';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import VoiceInputButton from './components/VoiceInputButton';
import VoiceWaveform from './components/VoiceWaveform';

const LANG_FLAGS  = { en: '🌐', ta: '🇮🇳', zh: '🇨🇳' };
const LANG_LABELS = { en: 'EN', ta: 'தமிழ்', zh: '中文' };
const LANG_ORDER  = ['en', 'ta', 'zh'];

const LISTENING_LABEL = { en: 'Listening...', ta: 'கேட்கிறேன்...', zh: '正在聆听...' };
const VOICE_HINT = {
  en: '🎤 Try saying: Show cost breakdown',
  ta: '🎤 சொல்லுங்கள்: செலவு பிரிவை காட்டு',
  zh: '🎤 试着说：显示成本分析',
};

export default function ChatPanel({ role, activeTab, onDashboardCommand }) {
  const [messages,     setMessages]     = useState([]);
  const [input,        setInput]        = useState('');
  const [loading,      setLoading]      = useState(false);
  const [detectedLang, setDetectedLang] = useState('en');
  const [prefLang,     setPrefLang]     = useState(
    () => localStorage.getItem('claude-obs-lang') ?? 'en',
  );
  const [interimVoice, setInterimVoice] = useState('');
  const [voiceError,   setVoiceError]   = useState(null);
  const [voiceHintShown, setVoiceHintShown] = useState(
    () => sessionStorage.getItem('claude-obs-voice-hint-shown') === '1',
  );
  const bottomRef = useRef(null);

  const { isListening, isSupported, startListening, stopListening, toggleListening } =
    useSpeechRecognition({
      lang: prefLang,
      onResult: (transcript, isFinal) => {
        if (isFinal) {
          setInput(transcript);
          setInterimVoice('');
          if (!voiceHintShown) {
            sessionStorage.setItem('claude-obs-voice-hint-shown', '1');
            setVoiceHintShown(true);
          }
          setTimeout(() => send(transcript), 300);
        } else {
          setInterimVoice(transcript);
        }
      },
      onError: (msg) => {
        setVoiceError(msg);
        setTimeout(() => setVoiceError(null), 2000);
      },
    });

  useEffect(() => { setMessages([]); setInput(''); }, [role, activeTab]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, loading]);

  // Push-to-talk Space bar
  useEffect(() => {
    function onKeyDown(e) {
      if (e.code === 'Space' && !e.target.matches('textarea, input') && isSupported && !isListening) {
        e.preventDefault();
        startListening();
      }
    }
    function onKeyUp(e) {
      if (e.code === 'Space' && !e.target.matches('textarea, input') && isListening) {
        stopListening();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
    };
  }, [isSupported, isListening, startListening, stopListening]);

  function cycleLang() {
    const next = LANG_ORDER[(LANG_ORDER.indexOf(prefLang) + 1) % LANG_ORDER.length];
    setPrefLang(next);
    try { localStorage.setItem('claude-obs-lang', next); } catch {}
  }

  async function send(text) {
    const userMsg = (text ?? input).trim();
    if (!userMsg) return;
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setInput('');
    setLoading(true);

    // ── Tier 1: multilingual local parser ────────────────────────────────────
    const command = parser.parse(userMsg, role);
    setDetectedLang(command.detectedLang);

    if (command.action !== 'unknown') {
      onDashboardCommand(command);
      setMessages(prev => [...prev, {
        role: 'assistant',
        text: command.explanation,
        followUps: command.followUps,
        lang: command.detectedLang,
      }]);
      setLoading(false);
      return;
    }

    // ── Tier 2: /api/chat (Anthropic) ────────────────────────────────────────
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg,
          role,
          history: messages.map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text })),
        }),
      });
      const data = await res.json();
      if (data.success) {
        const apiCommand = {
          action: 'show',
          widgets: data.widgets || [],
          explanation: data.explanation,
          detectedLang: 'en',
          followUps: data.followUps || [],
        };
        onDashboardCommand(apiCommand);
        setMessages(prev => [...prev, { role: 'assistant', text: data.explanation, followUps: data.followUps || [] }]);
        setLoading(false);
        return;
      }
      throw new Error(data.error || 'API error');
    } catch {
      // ── Tier 3: localIntentParse fallback ─────────────────────────────────
      const fallback = localIntentParse(userMsg, role);
      onDashboardCommand({ action: 'show', widgets: fallback.widgets, explanation: fallback.explanation, detectedLang: 'en', followUps: fallback.followUps });
      setMessages(prev => [...prev, { role: 'assistant', text: fallback.explanation, followUps: fallback.followUps }]);
    }
    setLoading(false);
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  }

  const suggRole = activeTab ?? role;
  const chips    = (MULTILINGUAL_SUGGESTIONS[prefLang]?.[suggRole] ?? MULTILINGUAL_SUGGESTIONS['en'][suggRole]) || [];
  const isEmpty  = messages.length === 0;

  return (
    <div className="chat-panel">
      <div className="chat-header">
        <span>Ask your dashboard</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {isListening && (
            <span className="voice-listening-status">
              <span className="voice-status-dot" />
              {LISTENING_LABEL[prefLang]}
            </span>
          )}
          <button className="lang-toggle" onClick={cycleLang} title="Switch language">
            {LANG_FLAGS[prefLang]} {LANG_LABELS[prefLang]}
          </button>
        </div>
      </div>
      {isEmpty ? (
        <div className="chat-suggestions">
          <div className="chat-suggestions-label">Try asking…</div>
          {isSupported && !voiceHintShown && (
            <button className="chip voice-hint-chip" onClick={() => startListening()}>
              {VOICE_HINT[prefLang]}
            </button>
          )}
          {chips.map((c, i) => (
            <button key={i} className="chip" onClick={() => send(c)}>{c}</button>
          ))}
        </div>
      ) : (
        <div className="chat-messages" style={{ alignItems: 'flex-end' }}>
          {messages.map((m, i) => (
            <div key={i}>
              <div className={`bubble-row ${m.role}`}>
                <div className={`bubble ${m.role}`}>
                  {m.role === 'assistant' && m.lang && m.lang !== 'en' && (
                    <span className="lang-flag">{LANG_FLAGS[m.lang]}</span>
                  )}
                  {m.text}
                </div>
              </div>
              {m.role === 'assistant' && m.followUps?.length > 0 && (
                <div className="bubble-followups">
                  {m.followUps.map((f, j) => (
                    <button key={j} className="chip followup" onClick={() => send(f)}>{f}</button>
                  ))}
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="bubble-row assistant">
              <div className="thinking">
                Thinking
                <div className="thinking-dots"><span /><span /><span /></div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      )}
      <div className="chat-input-area">
        {isListening && <VoiceWaveform />}
        <div className="chat-input-row">
          <VoiceInputButton
            isListening={isListening}
            isSupported={isSupported}
            disabled={loading}
            onToggle={toggleListening}
            errorMessage={voiceError}
          />
          <textarea
            className="chat-input"
            placeholder={isListening ? LISTENING_LABEL[prefLang] : 'Ask about adoption, cost, errors, latency…'}
            value={isListening ? interimVoice : input}
            onChange={e => { if (!isListening) setInput(e.target.value); }}
            onKeyDown={handleKeyDown}
            rows={1}
            style={isListening ? { color: 'var(--dim)', fontStyle: 'italic' } : undefined}
          />
          <button className="send-btn" onClick={() => send()} disabled={!input.trim() || loading} title="Send">➤</button>
        </div>
      </div>
    </div>
  );
}

function localIntentParse(text, role) {
  const t = text.toLowerCase();
  const widgets = [];
  if (t.includes('adoption') || (t.includes('who') && t.includes('using'))) widgets.push({ widgetId: 'adoption-chart', title: 'AI Adoption by Team', config: {} });
  if (t.includes('cost') || t.includes('spend') || t.includes('budget')) widgets.push({ widgetId: 'cost-breakdown', title: 'Cost Breakdown', config: {} });
  if (t.includes('trend') || t.includes('daily') || t.includes('over time')) widgets.push({ widgetId: 'trend-chart', title: 'Daily Trend', config: { metric: 'requests' } });
  if (t.includes('model') || t.includes('opus') || t.includes('sonnet') || t.includes('distribution')) widgets.push({ widgetId: 'model-pie', title: 'Model Distribution', config: {} });
  if (t.includes('error') || t.includes('failure')) widgets.push({ widgetId: 'error-trend', title: 'Error Trends', config: {} });
  if (t.includes('top user') || t.includes('most active')) widgets.push({ widgetId: 'top-users', title: 'Top Users', config: {} });
  if (t.includes('use case') || t.includes('purpose')) widgets.push({ widgetId: 'usecase-breakdown', title: 'AI Use Cases', config: {} });
  if (t.includes('heatmap') || t.includes('active hour')) widgets.push({ widgetId: 'hourly-heatmap', title: 'Activity Heatmap', config: {} });
  if (t.includes('latency') || t.includes('slow') || t.includes('p99')) widgets.push({ widgetId: 'latency-chart', title: 'Latency Percentiles', config: {} });
  if (t.includes('efficiency') || t.includes('cost per request')) widgets.push({ widgetId: 'cost-per-request', title: 'Cost Efficiency', config: {} });
  if (widgets.length === 0) widgets.push({ widgetId: 'kpi-cards', title: 'Overview', config: {} });
  const followUps = { cxo: ['Show cost trends', 'Which use cases dominate?'], 'eng-lead': ['Show latency trends', 'Who has the most errors?'], 'team-lead': ['Show model distribution', 'Team cost efficiency'], engineer: ['How do I reduce my cost?', 'Show my latency trends'] };
  return { widgets, explanation: `Here's what I found for "${text}". You can refine this further.`, followUps: followUps[role] || [] };
}
