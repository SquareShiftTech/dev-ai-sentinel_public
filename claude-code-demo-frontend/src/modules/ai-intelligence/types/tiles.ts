export type ChartType = "bar" | "line" | "pie";

export interface DashboardTile {
  tile_id: string;
  title: string;
  chartType: ChartType;
  data: Array<{ label: string; value: number }>;
  query?: Record<string, unknown>;
  layout?: { x: number; y: number; w: number; h: number };
  created_at?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  tileGenerated?: string;
}
