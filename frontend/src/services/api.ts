import type { AuditLogEntry, EligibilityResult, ShiftApplication, SubjectEquivalency } from "../types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";

async function request<T>(path: string, options: RequestInit = {}, token: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers ?? {})
    }
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.message ?? "Request failed");
  }

  return payload as T;
}

export function studentToken(studentId: string) {
  return `dev:student:${studentId}`;
}

export function adminToken(adminId: string) {
  return `dev:department_head:${adminId}`;
}

export async function checkEligibility(input: {
  student_id: string;
  current_program: string;
  target_program: string;
}, token: string) {
  return request<EligibilityResult>("/api/css/eligibility-check", {
    method: "POST",
    body: JSON.stringify(input)
  }, token);
}

export async function submitApplication(input: {
  student_id: string;
  student_name: string;
  current_program: string;
  target_program: string;
  reason_for_shifting: string;
}, token: string) {
  return request<{ application: ShiftApplication; equivalency: SubjectEquivalency }>(
    "/api/css/apply",
    {
      method: "POST",
      body: JSON.stringify(input)
    },
    token
  );
}

export async function fetchApplications(params: { studentId?: string; status?: string }, token: string) {
  const search = new URLSearchParams();
  if (params.studentId) {
    search.set("studentId", params.studentId);
  }
  if (params.status) {
    search.set("status", params.status);
  }

  return request<{ data: ShiftApplication[] }>(`/api/css/applications?${search.toString()}`, {}, token);
}

export async function fetchApplication(applicationId: string, token: string) {
  return request<ShiftApplication>(`/api/css/applications/${applicationId}`, {}, token);
}

export async function fetchEquivalency(applicationId: string, token: string) {
  return request<SubjectEquivalency>(`/api/css/applications/${applicationId}/equivalency`, {}, token);
}

export async function fetchAuditLogs(applicationId: string, token: string) {
  return request<{ data: AuditLogEntry[] }>(`/api/css/applications/${applicationId}/audits`, {}, token);
}

export async function fetchAllAuditLogs(token: string) {
  return request<{ data: AuditLogEntry[] }>("/api/css/audit-logs", {}, token);
}

export async function reviewApplication(
  applicationId: string,
  decision: "approved" | "rejected",
  remarks: string,
  token: string
) {
  return request<ShiftApplication>(`/api/css/applications/${applicationId}/review`, {
    method: "POST",
    body: JSON.stringify({ decision, remarks })
  }, token);
}
