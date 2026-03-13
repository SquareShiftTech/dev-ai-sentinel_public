import { useEffect } from "react";
import Dashboard from "@/ai-monitoring/Dashboard";
import "@/ai-monitoring/App.css";

export default function AIMonitoringPage() {
  useEffect(() => {
    document.body.classList.add("ai-monitoring-root");
    return () => {
      document.body.classList.remove("ai-monitoring-root");
    };
  }, []);

  return (
    <div className="ai-monitoring-root" style={{ height: "100%", minHeight: 0, overflow: "hidden", background: "#05080f" }}>
      <Dashboard />
    </div>
  );
}
