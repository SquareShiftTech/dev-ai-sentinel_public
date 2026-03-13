import type { DashboardTile } from "../../types/tiles";
import { TileCard } from "./TileCard";
import { LayoutGrid, MessageSquare } from "lucide-react";

interface TileGridProps {
  tiles: DashboardTile[];
  onRemove: (id: string) => void;
}

export function TileGrid({ tiles, onRemove }: TileGridProps) {
  if (tiles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-5">
          <LayoutGrid className="w-8 h-8 text-muted-foreground" />
        </div>
        <h3 className="text-base font-semibold text-foreground mb-2">No dashboard tiles yet</h3>
        <p className="text-sm text-muted-foreground max-w-sm mb-4">
          Use the AI assistant in the bottom-right corner to generate analytics tiles from natural language.
        </p>
        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 rounded-lg px-4 py-2.5">
          <MessageSquare className="w-3.5 h-3.5 text-primary" />
          <span>Try: &quot;Show top users by token usage&quot;</span>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {tiles.map((tile) => (
        <TileCard key={tile.tile_id} tile={tile} onRemove={onRemove} />
      ))}
    </div>
  );
}
