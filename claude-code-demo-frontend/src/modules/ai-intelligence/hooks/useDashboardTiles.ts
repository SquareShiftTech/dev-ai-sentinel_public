import { useState, useEffect, useCallback } from "react";
import type { DashboardTile, ChatMessage } from "../types/tiles";
import {
  fetchDashboardTiles,
  createDashboardTile,
  deleteDashboardTile,
  sendAnalyticsChat,
} from "../services/aiIntelligence.api";

export function useDashboardTiles() {
  const [tiles, setTiles] = useState<DashboardTile[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetchDashboardTiles().then((t) => {
      setTiles(t);
      setLoading(false);
    });
  }, []);

  const sendMessage = useCallback(
    async (content: string) => {
      const userMsg: ChatMessage = {
        id: `msg_${Date.now()}`,
        role: "user",
        content,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setSending(true);

      try {
        const res = await sendAnalyticsChat(content);

        if (res.action === "remove" && res.targetTitle) {
          const target = tiles.find((t) =>
            t.title.toLowerCase().includes(res.targetTitle!.toLowerCase())
          );
          if (target) {
            await deleteDashboardTile(target.tile_id);
            setTiles((prev) => prev.filter((t) => t.tile_id !== target.tile_id));
          }
        } else if (res.tile) {
          const newTile: DashboardTile = {
            tile_id: `tile_${Date.now()}`,
            ...res.tile,
            layout: {
              x: (tiles.length * 6) % 12,
              y: Math.floor(tiles.length / 2) * 4,
              w: 6,
              h: 4,
            },
            created_at: new Date().toISOString(),
          };
          await createDashboardTile(newTile);
          setTiles((prev) => [...prev, newTile]);
        }

        const asstMsg: ChatMessage = {
          id: `msg_${Date.now() + 1}`,
          role: "assistant",
          content: res.reply,
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, asstMsg]);
      } finally {
        setSending(false);
      }
    },
    [tiles]
  );

  const removeTile = useCallback(async (tileId: string) => {
    await deleteDashboardTile(tileId);
    setTiles((prev) => prev.filter((t) => t.tile_id !== tileId));
  }, []);

  return { tiles, messages, loading, sending, sendMessage, removeTile };
}
