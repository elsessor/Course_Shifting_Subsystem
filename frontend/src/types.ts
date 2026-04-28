export type PortalMode = "student" | "admin";
export type StudentTab = "eligibility" | "application" | "applications" | "catalog";
export type AdminSection = "applications" | "audit" | "settings";

export type ApplicationStatus =
  | "pending"
  | "under_review"
  | "approved"
  | "rejected"
  | "cancelled"
  | "waitlisted"
  | "awaiting_data"
  | "pending_cms_update";

export interface ShiftApplication {
  application_id: string;
  student_id: string;
  student_name: string;
  current_program: string;
  target_program: string;
  reason_for_shifting: string;
  gwa: number | null;
  units_completed: number | null;
  has_failing_major: boolean;
  has_financial_hold: boolean;
  has_academic_alert: boolean;
  slot_available: boolean;
  status: ApplicationStatus;
  submitted_at: string;
  reviewed_by: string | null;
  decision_at: string | null;
  remarks: string | null;
  waitlist_position?: number | null;
  rejection_reason_code?: string | null;
}

export interface EligibilityResult {
  student_id: string;
  current_program: string;
  target_program: string;
  checks: {
    minimum_gwa_required: number;
    student_gwa: number;
    gwa_eligible: boolean;
    no_failing_major: boolean;
    no_financial_hold: boolean;
    no_academic_alert: boolean;
    slot_available: boolean;
    available_slots: number;
    curriculum_found: boolean;
  };
  failing_subjects: Array<{
    subject_code: string;
    subject_name: string;
    units: number;
    grade: number | "INC";
    category: "major" | "minor" | "general";
  }>;
  alerts: string[];
  hold_type: string | null;
  overall_eligible: boolean;
}

export interface AuditLogEntry {
  id: string;
  application_id: string;
  actor_id: string;
  actor_role: string;
  action: string;
  details: Record<string, unknown>;
  timestamp: string;
}

export interface SubjectEquivalency {
  equivalency_id: string;
  application_id: string;
  student_id: string;
  credited_subjects: Array<{
    subject_code: string;
    equivalent_to: string;
    units: number;
    grade: number | "INC";
    status: "credited";
  }>;
  retake_subjects: string[];
  new_units_required: number;
  generated_at: string;
}

export interface ProgramCatalogItem {
  code: string;
  title: string;
  fullLabel: string;
  department: string;
  units: number;
  slots: number;
  popular?: boolean;
  description: string;
  highlights: string[];
}
