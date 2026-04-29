import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { StudentDashboard } from "./pages/StudentDashboard";
import { AdminDashboard } from "./pages/AdminDashboard";
import { RootLayout } from "./components/layouts/RootLayout";
import { getCurrentUserRole } from "./constants/mockData";
import type { PortalMode } from "./types";

function AppContent() {
  const [portalMode, setPortalMode] = useState<PortalMode>("student");
  const [userRole] = useState<"student" | "admin">(() => getCurrentUserRole());
  const location = useLocation();

  useEffect(() => {
    if (location.pathname === "/admin") {
      setPortalMode("admin");
    } else if (location.pathname === "/student") {
      setPortalMode("student");
    }
  }, [location.pathname]);

  const studentRouteElement = <StudentDashboard />;
  const adminRouteElement = <AdminDashboard />;
  const defaultRoute = userRole === "admin" ? "/admin" : "/student";

  return (
    <Routes>
      <Route element={<RootLayout portalMode={portalMode} onPortalModeChange={setPortalMode} userRole={userRole} />}>
        <Route path="/student" element={studentRouteElement} />
        <Route path="/admin" element={adminRouteElement} />
        <Route path="/" element={<Navigate to={defaultRoute} replace />} />
      </Route>
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
