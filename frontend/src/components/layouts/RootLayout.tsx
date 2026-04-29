import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import type { AdminSection, PortalMode, StudentTab } from "../../types";
import { useState } from "react";

interface RootLayoutProps {
  portalMode: PortalMode;
  onPortalModeChange: (mode: PortalMode) => void;
  userRole: "student" | "admin";
}

export function RootLayout({ portalMode, onPortalModeChange, userRole }: RootLayoutProps) {
  const [studentTab, setStudentTab] = useState<StudentTab>("eligibility");
  const [adminSection, setAdminSection] = useState<AdminSection>("applications");

  return (
    <div className="app-shell">
      <Sidebar
        portalMode={portalMode}
        onPortalModeChange={onPortalModeChange}
        adminSection={adminSection}
        onAdminSectionChange={setAdminSection}
        studentTab={studentTab}
        onStudentTabChange={setStudentTab}
        userRole={userRole}
      />
      <main className="main-content">
        <Outlet context={{ adminSection, setAdminSection, studentTab, setStudentTab }} />
      </main>
    </div>
  );
}
