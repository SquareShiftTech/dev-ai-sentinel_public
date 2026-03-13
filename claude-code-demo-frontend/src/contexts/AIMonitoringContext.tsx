import { createContext, useContext, useState, useCallback, ReactNode } from "react";

export const ROLES = [
  { id: "cxo", label: "CXO", icon: "👔" },
  { id: "eng-lead", label: "Engineering Lead", icon: "🏗️" },
  { id: "team-lead", label: "Team Lead", icon: "👥" },
  { id: "engineer", label: "Developer", icon: "💻" },
] as const;

export const VISIBLE_TABS: Record<string, string[]> = {
  cxo: ["cxo", "eng-lead", "team-lead", "engineer"],
  "eng-lead": ["eng-lead", "team-lead", "engineer"],
  "team-lead": ["team-lead", "engineer"],
  engineer: ["engineer"],
};

export const TAB_TITLES: Record<string, string> = {
  cxo: "Executive View",
  "eng-lead": "Engineering Lead View",
  "team-lead": "Team Lead View",
  engineer: "Engineer View",
};

type RoleId = (typeof ROLES)[number]["id"];

interface AIMonitoringContextType {
  viewerRole: RoleId;
  setViewerRole: (r: RoleId) => void;
  activeTab: RoleId;
  setActiveTab: (tab: RoleId) => void;
  handlePersonaChange: (newRole: RoleId) => void;
  handleTabChange: (tab: RoleId) => void;
}

const AIMonitoringContext = createContext<AIMonitoringContextType | null>(null);

export function AIMonitoringProvider({ children }: { children: ReactNode }) {
  const [viewerRole, setViewerRole] = useState<RoleId>("cxo");
  const [activeTab, setActiveTab] = useState<RoleId>("cxo");

  const handlePersonaChange = useCallback((newRole: RoleId) => {
    setViewerRole(newRole);
    setActiveTab(newRole);
  }, []);

  const handleTabChange = useCallback((tab: RoleId) => {
    setActiveTab(tab);
  }, []);

  return (
    <AIMonitoringContext.Provider
      value={{
        viewerRole,
        setViewerRole,
        activeTab,
        setActiveTab,
        handlePersonaChange,
        handleTabChange,
      }}
    >
      {children}
    </AIMonitoringContext.Provider>
  );
}

export function useAIMonitoring() {
  const ctx = useContext(AIMonitoringContext);
  return ctx;
}
