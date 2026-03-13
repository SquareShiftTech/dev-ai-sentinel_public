import { Skeleton } from "@/components/ui/skeleton";
import { useCostBreakdown } from "../../hooks/useCostBreakdown";
import { CostNodeGraph } from "./CostNodeGraph";

export function CostBreakdownTab() {
  const { tree, loading, loadingChildren, loadChildren } = useCostBreakdown();

  if (loading || !tree) {
    return <Skeleton className="h-[400px] rounded-xl w-full" />;
  }

  return (
    <div className="w-full min-w-0 space-y-5">
      <CostNodeGraph
        tree={tree}
        searchQuery=""
        loadChildren={loadChildren}
        loadingChildren={loadingChildren}
      />
    </div>
  );
}
