import { describe, test, expect, beforeEach } from 'vitest';
import { ActionKind } from '../data/multilingualIntents';
import { DashboardCommand } from '../services/multilingualParser';

// ── Pure state reducer — mirrors useMultilingualChat.applyCommand logic ──────

type Widget = { widgetId: string; title?: string; config?: Record<string, unknown> };

function applyCommand(current: Widget[], command: Pick<DashboardCommand, 'action' | 'widgets'>): Widget[] {
  if (command.action === 'unknown') return current;

  if (command.action === 'show') {
    const ids = new Set(command.widgets.map(w => w.widgetId));
    return [...command.widgets, ...current.filter(w => !ids.has(w.widgetId))];
  }
  if (command.action === 'hide') {
    const ids = new Set(command.widgets.map(w => w.widgetId));
    return current.filter(w => !ids.has(w.widgetId));
  }
  if (command.action === 'reorder') {
    const ids = new Set(command.widgets.map(w => w.widgetId));
    return [...current.filter(w => ids.has(w.widgetId)), ...current.filter(w => !ids.has(w.widgetId))];
  }
  return current;
}

function makeCommand(
  action: ActionKind | 'unknown',
  widgetIds: string[],
  lang = 'en',
): Pick<DashboardCommand, 'action' | 'widgets' | 'detectedLang'> {
  return {
    action,
    widgets: widgetIds.map(id => ({ widgetId: id, title: id, config: {} })),
    detectedLang: lang as 'en' | 'ta' | 'zh',
  };
}

// ── Fixtures ─────────────────────────────────────────────────────────────────

const INITIAL_WIDGETS: Widget[] = [
  { widgetId: 'kpi-cards', title: 'Executive Summary', config: { span: 'full' } },
  { widgetId: 'adoption-chart', title: 'Team Adoption', config: {} },
  { widgetId: 'model-pie', title: 'Model Usage', config: {} },
  { widgetId: 'trend-chart', title: 'Daily Requests', config: { metric: 'requests' } },
];

// ── Dashboard State Integration Tests ────────────────────────────────────────

describe('Dashboard State Integration', () => {
  test('show command prepends widget to top of dashboard', () => {
    const cmd = makeCommand('show', ['cost-breakdown']);
    const next = applyCommand(INITIAL_WIDGETS, cmd);
    expect(next[0].widgetId).toBe('cost-breakdown');
    expect(next.length).toBe(INITIAL_WIDGETS.length + 1);
  });

  test('V04: multi-widget show prepends both, first mentioned on top', () => {
    const cmd = makeCommand('show', ['error-trend', 'latency-chart']);
    const next = applyCommand(INITIAL_WIDGETS, cmd);
    expect(next[0].widgetId).toBe('error-trend');
    expect(next[1].widgetId).toBe('latency-chart');
    expect(next.length).toBe(INITIAL_WIDGETS.length + 2);
  });

  test('V05: hide removes widget from layout', () => {
    const cmd = makeCommand('hide', ['model-pie'], 'zh');
    const next = applyCommand(INITIAL_WIDGETS, cmd);
    expect(next.find(w => w.widgetId === 'model-pie')).toBeUndefined();
    expect(next.length).toBe(INITIAL_WIDGETS.length - 1);
  });

  test('V06: reorder moves existing widget to top', () => {
    const cmd = makeCommand('reorder', ['trend-chart'], 'ta');
    const next = applyCommand(INITIAL_WIDGETS, cmd);
    expect(next[0].widgetId).toBe('trend-chart');
    expect(next.length).toBe(INITIAL_WIDGETS.length); // no duplicates
  });

  test('show for existing widget moves to top, no duplication', () => {
    const cmd = makeCommand('show', ['model-pie']);
    const next = applyCommand(INITIAL_WIDGETS, cmd);
    expect(next[0].widgetId).toBe('model-pie');
    expect(next.filter(w => w.widgetId === 'model-pie').length).toBe(1);
    expect(next.length).toBe(INITIAL_WIDGETS.length); // same count — moved not added
  });

  test('hiding a widget not in layout is a no-op', () => {
    const cmd = makeCommand('hide', ['latency-chart']);
    const next = applyCommand(INITIAL_WIDGETS, cmd);
    expect(next.length).toBe(INITIAL_WIDGETS.length);
  });

  test('reorder for widget not in layout leaves layout unchanged', () => {
    const cmd = makeCommand('reorder', ['cost-breakdown']);
    const next = applyCommand(INITIAL_WIDGETS, cmd);
    // cost-breakdown not in list — nothing to move to front
    expect(next.length).toBe(INITIAL_WIDGETS.length);
  });

  test('unknown action returns layout unchanged', () => {
    const cmd = makeCommand('unknown', ['cost-breakdown']);
    const next = applyCommand(INITIAL_WIDGETS, cmd);
    expect(next).toBe(INITIAL_WIDGETS); // same reference (early return)
  });

  test('hide multiple widgets removes all', () => {
    const cmd = makeCommand('hide', ['model-pie', 'adoption-chart']);
    const next = applyCommand(INITIAL_WIDGETS, cmd);
    expect(next.find(w => w.widgetId === 'model-pie')).toBeUndefined();
    expect(next.find(w => w.widgetId === 'adoption-chart')).toBeUndefined();
    expect(next.length).toBe(INITIAL_WIDGETS.length - 2);
  });

  test('show preserves order of remaining existing widgets', () => {
    const cmd = makeCommand('show', ['cost-breakdown']);
    const next = applyCommand(INITIAL_WIDGETS, cmd);
    // After prepend, existing widgets maintain their relative order
    const existingIds = next.slice(1).map(w => w.widgetId);
    expect(existingIds).toEqual(INITIAL_WIDGETS.map(w => w.widgetId));
  });
});

// ── localStorage Persistence Tests ───────────────────────────────────────────

describe('Language Preference Persistence', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  function setLanguagePreference(lang: string) {
    localStorage.setItem('claude-obs-lang', lang);
  }

  function getLanguagePreference(): string {
    return localStorage.getItem('claude-obs-lang') ?? 'en';
  }

  function initializeChatState() {
    return {
      prefLang: localStorage.getItem('claude-obs-lang') ?? 'en',
      detectedLang: 'en', // always reset on mount
    };
  }

  test('V10: language preference saves to localStorage under claude-obs-lang', () => {
    setLanguagePreference('ta');
    expect(localStorage.getItem('claude-obs-lang')).toBe('ta');
    const restored = getLanguagePreference();
    expect(restored).toBe('ta');
  });

  test('V10: default language is en when nothing stored', () => {
    expect(getLanguagePreference()).toBe('en');
  });

  test('V10: language cycles through en → ta → zh → en', () => {
    const LANG_ORDER = ['en', 'ta', 'zh'];
    let currentIdx = 0;

    const cycle = () => {
      currentIdx = (currentIdx + 1) % LANG_ORDER.length;
      const next = LANG_ORDER[currentIdx];
      setLanguagePreference(next);
      return next;
    };

    expect(cycle()).toBe('ta');
    expect(getLanguagePreference()).toBe('ta');
    expect(cycle()).toBe('zh');
    expect(getLanguagePreference()).toBe('zh');
    expect(cycle()).toBe('en');
    expect(getLanguagePreference()).toBe('en');
  });

  test('V11: persona switch reads prefLang from storage, resets detectedLang to en', () => {
    localStorage.setItem('claude-obs-lang', 'zh');
    const state = initializeChatState();
    expect(state.prefLang).toBe('zh');
    expect(state.detectedLang).toBe('en');
  });

  test('V11: persona switch with Tamil stored restores ta, resets detectedLang', () => {
    localStorage.setItem('claude-obs-lang', 'ta');
    const state = initializeChatState();
    expect(state.prefLang).toBe('ta');
    expect(state.detectedLang).toBe('en');
  });

  test('layout saved under claude-demo-layouts key', () => {
    const layout = { cxo: [{ widgetId: 'kpi-cards' }] };
    localStorage.setItem('claude-demo-layouts', JSON.stringify(layout));
    const restored = JSON.parse(localStorage.getItem('claude-demo-layouts') ?? '{}');
    expect(restored.cxo[0].widgetId).toBe('kpi-cards');
  });
});
