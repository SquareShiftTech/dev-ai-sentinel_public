import { Sparkles } from "lucide-react";
import { AIIntelligenceTabs } from "../components/AIIntelligenceTabs";

export default function AIIntelligencePage() {
  return (
    <div className="page-container space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="page-title text-xl font-bold text-foreground">Cost Attributes</h1>
          <p className="page-subtitle text-sm text-muted-foreground mt-1">
            Explore hierarchical cost breakdowns across all Organization, projects and users.
          </p>
        </div>
      </div>

      <AIIntelligenceTabs />
    </div>
  );
}
