import { useCallback } from 'react';
import { parser } from '../services/multilingualParser';
import type { DashboardCommand } from '../services/multilingualParser';
import type { RoleId } from '../data/multilingualIntents';

export type { DashboardCommand };

export function useMultilingualChat() {
  const processMessage = useCallback(
    (text: string, role?: RoleId): DashboardCommand => parser.parse(text, role),
    [],
  );

  const applyCommand = useCallback(
    (
      command: DashboardCommand,
      setWidgetLayouts: React.Dispatch<React.SetStateAction<Record<string, unknown[]>>>,
      activeTab: string,
    ) => {
      if (command.action === 'unknown') return;

      setWidgetLayouts((prev) => {
        const current = (prev[activeTab] ?? []) as Array<{ widgetId: string }>;
        let updated: Array<{ widgetId: string }>;

        if (command.action === 'show') {
          const ids = new Set(command.widgets.map((w) => w.widgetId));
          updated = [...command.widgets, ...current.filter((w) => !ids.has(w.widgetId))];
        } else if (command.action === 'hide') {
          const ids = new Set(command.widgets.map((w) => w.widgetId));
          updated = current.filter((w) => !ids.has(w.widgetId));
        } else if (command.action === 'reorder') {
          const ids = new Set(command.widgets.map((w) => w.widgetId));
          updated = [
            ...current.filter((w) => ids.has(w.widgetId)),
            ...current.filter((w) => !ids.has(w.widgetId)),
          ];
        } else {
          updated = current;
        }

        const next = { ...prev, [activeTab]: updated };
        try {
          localStorage.setItem('claude-demo-layouts', JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
        return next;
      });
    },
    [],
  );

  return { processMessage, applyCommand };
}
