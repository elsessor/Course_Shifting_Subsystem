import { ShieldCheck, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { currentStudent } from "../../constants/mockData";
import type { AdminSection, PortalMode, StudentTab } from "../../types";

interface SidebarProps {
  portalMode: PortalMode;
  onPortalModeChange: (mode: PortalMode) => void;
  adminSection: AdminSection;
  onAdminSectionChange: (section: AdminSection) => void;
  studentTab: StudentTab;
  onStudentTabChange: (tab: StudentTab) => void;
  userRole: "student" | "admin";
}

export function Sidebar({ portalMode, onPortalModeChange, adminSection, onAdminSectionChange, studentTab, onStudentTabChange, userRole }: SidebarProps) {
  const navigate = useNavigate();

  const handlePortalChange = (mode: PortalMode) => {
    onPortalModeChange(mode);
    if (mode === "student") {
      navigate("/student");
    } else {
      navigate("/admin");
    }
  };
  return (
    <aside className="sidebar">
      <div className="brand-block">
        <h1>IAE System</h1>
        <p>Course Shifting Module</p>
      </div>

      <div className="sidebar-group">
        <span className="sidebar-label">CURRENT</span>
        {portalMode === "student" && (
          <button className="nav-button active">
            <User size={20} />
            <span>Student Portal</span>
          </button>
        )}
        {portalMode === "admin" && (
          <button className="nav-button active">
            <ShieldCheck size={20} />
            <span>Admin Review</span>
          </button>
        )}
      </div>

      <div className="sidebar-group">
        <span className="sidebar-label">{portalMode === "student" ? "QUICK LINKS" : "ADMIN TOOLS"}</span>
        {portalMode === "student" && (
          <>
            <button
              className={studentTab === "eligibility" ? "link-row selected" : "link-row"}
              onClick={() => onStudentTabChange("eligibility")}
            >
              Eligibility Checker
            </button>
            <button
              className={studentTab === "application" ? "link-row selected" : "link-row"}
              onClick={() => onStudentTabChange("application")}
            >
              New Application
            </button>
            <button
              className={studentTab === "applications" ? "link-row selected" : "link-row"}
              onClick={() => onStudentTabChange("applications")}
            >
              My Applications
            </button>
            <button
              className={studentTab === "catalog" ? "link-row selected" : "link-row"}
              onClick={() => onStudentTabChange("catalog")}
            >
              Program Catalog
            </button>
          </>
        )}
        {portalMode === "admin" && (
          <>
            <button
              className={adminSection === "applications" ? "link-row selected" : "link-row"}
              onClick={() => onAdminSectionChange("applications")}
            >
              All Applications
            </button>
            <button
              className={adminSection === "audit" ? "link-row selected" : "link-row"}
              onClick={() => onAdminSectionChange("audit")}
            >
              Audit Logs
            </button>
            <button
              className={adminSection === "settings" ? "link-row selected" : "link-row"}
              onClick={() => onAdminSectionChange("settings")}
            >
              System Settings
            </button>
          </>
        )}
      </div>

      <div className="profile-card">
        <div className="avatar">JD</div>
        <div>
          <strong>Juan Dela Cruz</strong>
          <span>{currentStudent.id}</span>
        </div>
      </div>
    </aside>
  );
}
