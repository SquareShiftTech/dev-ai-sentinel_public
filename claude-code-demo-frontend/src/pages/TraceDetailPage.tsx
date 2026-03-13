import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function TraceDetailPage() {
  const { traceId } = useParams<{ traceId: string }>();
  const navigate = useNavigate();

  return (
    <div className="page-container">
      <div className="page-header flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => navigate("/trace-intelligence")} className="gap-1">
          <ArrowLeft className="w-4 h-4" />
          Back to Trace Intelligence
        </Button>
      </div>
      <div className="card-hover-glow rounded-xl border border-border bg-card p-6">
        <h1 className="text-lg font-semibold text-foreground">Trace Detail</h1>
        <p className="text-sm text-muted-foreground mt-1">Trace ID: {traceId}</p>
        <p className="text-sm text-muted-foreground mt-2">Full trace detail view can be wired to the observability API here.</p>
      </div>
    </div>
  );
}
