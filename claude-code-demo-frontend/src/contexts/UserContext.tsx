import { createContext, useContext, useState, useMemo, useEffect, ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { mockUserProjects, mockUserAgents } from "@/lib/mockData";
import { observabilityApi, type ListUserResponse } from "@/lib/claudeCodeObservabilityApi";
import { useAuth } from "@/contexts/AuthContext";

export type UserRole = "user" | "admin";

export interface AppUser {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  avatar: string;
}

function initials(name: string): string {
  return name.split(/\s+/).map((s) => s[0]).join("").toUpperCase().slice(0, 2) || "?";
}

function mapApiUserToAppUser(u: ListUserResponse): AppUser {
  const name = typeof u.name === "string" ? u.name : (u as { name?: string; email?: string }).email ?? u.id ?? "";
  const email = u.email || "";
  return {
    id: u.id,
    name,
    email,
    role: (u.role?.toLowerCase() === "admin" ? "admin" : "user") as UserRole,
    avatar: initials(name),
  };
}

const PLACEHOLDER_USER: AppUser = {
  id: "",
  name: "Loading...",
  role: "user",
  email: "",
  avatar: "?",
};

export const VIEWING_ALL_USER: AppUser = {
  id: "all",
  name: "All",
  role: "user",
  email: "",
  avatar: "All",
};

interface UserContextType {
  currentUser: AppUser;
  viewingUser: AppUser;
  setViewingUser: (user: AppUser) => void;
  isManager: boolean;
  usersList: AppUser[];
  getProjectIdsForUser: (userId: string) => string[];
  getAgentIdsForUser: (userId: string) => string[];
}

const UserContext = createContext<UserContextType | null>(null);

function initialsFromEmail(email: string): string {
  const part = email.split("@")[0] ?? "";
  return part.slice(0, 2).toUpperCase() || "?";
}

export function UserProvider({ children }: { children: ReactNode }) {
  const { loggedInEmail, role: authRole, isAdmin } = useAuth();
  const { data: apiUsers } = useQuery({
    queryKey: ["claude-code-observability", "users"],
    queryFn: () => observabilityApi.getUsers(),
    staleTime: 5 * 60_000,
    enabled: isAdmin,
  });

  const usersList = useMemo(() => (apiUsers ? apiUsers.map(mapApiUserToAppUser) : []), [apiUsers]);
  const [currentUser, setCurrentUser] = useState<AppUser>(() => PLACEHOLDER_USER);
  const [viewingUser, setViewingUserState] = useState<AppUser>(() => PLACEHOLDER_USER);

  useEffect(() => {
    if (!loggedInEmail) return;
    const normalizedLogin = loggedInEmail.trim().toLowerCase();
    if (isAdmin && usersList.length > 0) {
      const matched = usersList.find((u) => (u.email || "").trim().toLowerCase() === normalizedLogin);
      if (matched) {
        setCurrentUser({ ...matched, role: authRole });
        setViewingUserState((prev) => (prev.id === "all" ? prev : { ...matched, role: authRole }));
        return;
      }
    }
    const synthetic: AppUser = {
      id: loggedInEmail,
      name: normalizedLogin.split("@")[0] ?? loggedInEmail,
      email: loggedInEmail,
      role: authRole,
      avatar: initialsFromEmail(loggedInEmail),
    };
    setCurrentUser(synthetic);
    setViewingUserState((prev) => (prev.id === "all" ? prev : synthetic));
  }, [loggedInEmail, authRole, isAdmin, usersList]);

  const setViewingUser = (user: AppUser) => setViewingUserState(user);

  const getProjectIdsForUser = (userId: string) => mockUserProjects[userId]?.projects.map((p) => p.id) || [];
  const getAgentIdsForUser = (userId: string) => mockUserAgents[userId]?.agents.map((a) => a.id) || [];

  return (
    <UserContext.Provider
      value={{
        currentUser,
        viewingUser,
        setViewingUser,
        isManager: isAdmin,
        usersList,
        getProjectIdsForUser,
        getAgentIdsForUser,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error("useUser must be used within UserProvider");
  return ctx;
}
