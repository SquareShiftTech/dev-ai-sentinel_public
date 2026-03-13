import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardTiles } from "../../hooks/useDashboardTiles";
import { TileGrid } from "./TileGrid";
import { FloatingChatAssistant } from "./FloatingChatAssistant";

export function AIChatTab() {
  const { tiles, messages, loading, sending, sendMessage, removeTile } = useDashboardTiles();

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-[260px] rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="min-h-[400px]">
        <TileGrid tiles={tiles} onRemove={removeTile} />
      </div>

      <FloatingChatAssistant messages={messages} sending={sending} onSend={sendMessage} />
    </div>
  );
}
