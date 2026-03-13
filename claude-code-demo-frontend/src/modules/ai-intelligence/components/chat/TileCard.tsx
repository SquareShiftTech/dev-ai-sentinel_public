import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DashboardTile } from "../../types/tiles";
import { TileChart } from "./TileChart";

interface TileCardProps {
  tile: DashboardTile;
  onRemove: (id: string) => void;
}

export function TileCard({ tile, onRemove }: TileCardProps) {
  return (
    <div className="card-hover-glow h-full flex flex-col rounded-xl border border-border bg-card shadow-sm transition-shadow hover:shadow-md">
      <div className="flex flex-row items-center justify-between gap-2 pb-2 px-4 pt-4 shrink-0">
        <h3 className="text-sm font-semibold text-foreground leading-tight truncate pr-2">
          {tile.title}
        </h3>
        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-destructive"
            onClick={() => onRemove(tile.tile_id)}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
      <div className="flex-1 px-4 pb-4 pt-0 min-h-0">
        <div className="h-full min-h-[180px]">
          <TileChart chartType={tile.chartType} data={tile.data} />
        </div>
      </div>
    </div>
  );
}
