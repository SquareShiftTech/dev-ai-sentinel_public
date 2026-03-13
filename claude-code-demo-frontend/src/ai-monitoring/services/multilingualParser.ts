import {
  Lang,
  ActionKind,
  WIDGET_INTENTS,
  ACTION_KEYWORDS,
  RESPONSE_TEMPLATES,
  MULTILINGUAL_SUGGESTIONS,
  RoleId,
} from '../data/multilingualIntents';

export interface DashboardCommand {
  action: ActionKind | 'unknown';
  widgets: Array<{ widgetId: string; title: string; config: Record<string, unknown> }>;
  explanation: string;
  detectedLang: Lang;
  followUps: string[];
}

export class MultilingualIntentParser {
  detectLanguage(text: string): Lang {
    for (const ch of text) {
      const cp = ch.codePointAt(0) ?? 0;
      // Tamil Unicode block U+0B80–U+0BFF
      if (cp >= 0x0b80 && cp <= 0x0bff) return 'ta';
      // CJK Unified Ideographs U+4E00–U+9FFF
      if (cp >= 0x4e00 && cp <= 0x9fff) return 'zh';
    }
    return 'en';
  }

  detectAction(text: string, lang: Lang): ActionKind | null {
    const lower = text.toLowerCase();
    // Check hide and reorder before show to avoid masking explicit intents
    for (const action of ['hide', 'reorder', 'show'] as ActionKind[]) {
      const keywords = ACTION_KEYWORDS[action][lang];
      if (keywords.some((kw) => lower.includes(kw.toLowerCase()))) {
        return action;
      }
    }
    return null;
  }

  matchWidgets(
    text: string,
    lang: Lang,
  ): Array<{ widgetId: string; title: string; config: Record<string, unknown> }> {
    const lower = text.toLowerCase();
    const matched: Array<{ widgetId: string; title: string; config: Record<string, unknown> }> = [];
    for (const intent of WIDGET_INTENTS) {
      // Check primary language keywords; for non-English, also check English as fallback
      // so mixed-script inputs (e.g. Tamil action + English widget name) work correctly.
      const langsToCheck: Lang[] = lang === 'en' ? ['en'] : [lang, 'en'];
      const hits = langsToCheck.some((l) =>
        intent.keywords[l].some((kw) => lower.includes(kw.toLowerCase())),
      );
      if (hits) {
        matched.push({
          widgetId: intent.widgetId,
          title: intent.defaultTitle[lang],
          config: intent.defaultConfig,
        });
      }
    }
    return matched;
  }

  parse(text: string, role?: RoleId): DashboardCommand {
    const lang = this.detectLanguage(text);
    const action = this.detectAction(text, lang);
    const widgets = this.matchWidgets(text, lang);

    if (widgets.length === 0) {
      return {
        action: 'unknown',
        widgets: [],
        explanation: RESPONSE_TEMPLATES[lang].unknown(),
        detectedLang: lang,
        followUps: [],
      };
    }

    const resolvedAction: ActionKind = action ?? 'show';
    const titles = widgets.map((w) => w.title);
    const explanation = RESPONSE_TEMPLATES[lang][resolvedAction](titles);

    const followUpRole: RoleId = role ?? 'cxo';
    const followUps = MULTILINGUAL_SUGGESTIONS[lang][followUpRole].slice(0, 2);

    return {
      action: resolvedAction,
      widgets,
      explanation,
      detectedLang: lang,
      followUps,
    };
  }
}

// Singleton — no mutable state, safe to share across renders
export const parser = new MultilingualIntentParser();
