import { createContext, useContext, useState, useCallback, ReactNode } from "react";

const AUTH_STORAGE_KEY = "claude-demo-auth";
const AUTH_EMAIL_KEY = "claude-demo-email";

export const FIXED_CREDENTIALS: Record<string, { password: string; role: "user" | "admin" }> = {
  "himal@squareshift.co": { password: "llmObservability@123", role: "admin" },
  "karthick.s@squareshift.co": { password: "llmObservability@123", role: "admin" },
  "vijay@squareshift.co": { password: "llmObservability@123", role: "user" },
  "aananth@squareshift.co": { password: "llmObservability@123", role: "admin" },
};

function normalizeEmail(email: string): string {
  return email?.trim().toLowerCase() ?? "";
}

export function isFixedCredential(email: string, password: string): boolean {
  const key = normalizeEmail(email);
  const cred = FIXED_CREDENTIALS[key];
  return !!cred && cred.password === password;
}

export function getRoleForEmail(email: string | null): "user" | "admin" {
  if (!email) return "user";
  const key = normalizeEmail(email);
  const cred = FIXED_CREDENTIALS[key];
  return cred?.role ?? "user";
}

interface AuthContextType {
  isAuthenticated: boolean;
  loggedInEmail: string | null;
  role: "user" | "admin";
  isAdmin: boolean;
  login: (email: string, password: string) => boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => localStorage.getItem(AUTH_STORAGE_KEY) === "true");
  const [loggedInEmail, setLoggedInEmail] = useState<string | null>(() => localStorage.getItem(AUTH_EMAIL_KEY));

  const login = useCallback((email: string, password: string): boolean => {
    const trimmed = email?.trim();
    if (!trimmed || !isFixedCredential(trimmed, password)) return false;
    setIsAuthenticated(true);
    setLoggedInEmail(trimmed);
    localStorage.setItem(AUTH_STORAGE_KEY, "true");
    localStorage.setItem(AUTH_EMAIL_KEY, trimmed);
    return true;
  }, []);

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    setLoggedInEmail(null);
    localStorage.removeItem(AUTH_STORAGE_KEY);
    localStorage.removeItem(AUTH_EMAIL_KEY);
  }, []);

  const role = getRoleForEmail(loggedInEmail);
  const isAdmin = role === "admin";

  return (
    <AuthContext.Provider value={{ isAuthenticated, loggedInEmail, role, isAdmin, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
