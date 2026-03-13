import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { AppLayout } from "@/components/AppLayout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AuthProvider } from "@/contexts/AuthContext";
import { UserProvider } from "@/contexts/UserContext";
import { AIMonitoringProvider } from "@/contexts/AIMonitoringContext";
import LoginPage from "@/pages/LoginPage";
import TraceIntelligencePage from "@/pages/TraceIntelligencePage";
import NotificationsPage from "@/pages/NotificationsPage";
import TraceDetailPage from "@/pages/TraceDetailPage";
import AIMonitoringPage from "@/pages/AIMonitoringPage";
import AIIntelligencePage from "@/modules/ai-intelligence/pages/AIIntelligencePage";
import ValidatorPage from "@/ai-monitoring/__tests__/ValidatorPage";

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastContainer position="top-right" autoClose={3000} theme="dark" />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/*"
              element={
                <ProtectedRoute>
                  <UserProvider>
                    <AIMonitoringProvider>
                      <AppLayout>
                        <Routes>
                        <Route path="/" element={<Navigate to="/trace-intelligence" replace />} />
                        <Route path="/trace-intelligence" element={<TraceIntelligencePage />} />
                        <Route path="/notifications" element={<NotificationsPage />} />
                        <Route path="/traces/:traceId" element={<TraceDetailPage />} />
                        <Route path="/ai-intelligence" element={<AIIntelligencePage />} />
                        <Route path="/ai-monitoring" element={<AIMonitoringPage />} />
                        {import.meta.env.DEV && (
                          <Route path="/ai-monitoring/validator" element={<ValidatorPage />} />
                        )}
                        <Route path="*" element={<Navigate to="/trace-intelligence" replace />} />
                        </Routes>
                      </AppLayout>
                    </AIMonitoringProvider>
                  </UserProvider>
                </ProtectedRoute>
              }
            />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
