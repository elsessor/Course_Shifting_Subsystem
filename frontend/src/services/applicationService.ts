import type { ShiftApplication, EligibilityResult, SubjectEquivalency, AuditLogEntry } from "../types";
import * as api from "./api";

export async function checkEligibility(input: {
  student_id: string;
  current_program: string;
  target_program: string;
}, token: string) {
  return api.checkEligibility(input, token);
}

export async function submitApplication(input: {
  student_id: string;
  student_name: string;
  current_program: string;
  target_program: string;
  reason_for_shifting: string;
}, token: string) {
  return api.submitApplication(input, token);
}

export async function getStudentApplications(studentId: string, token: string) {
  return api.fetchApplications({ studentId }, token);
}

export async function getAllApplications(token: string) {
  return api.fetchApplications({}, token);
}

export async function getApplicationById(applicationId: string, token: string) {
  return api.fetchApplication(applicationId, token);
}

export async function getApplicationEquivalency(applicationId: string, token: string) {
  return api.fetchEquivalency(applicationId, token);
}

export async function getApplicationAuditLogs(applicationId: string, token: string) {
  return api.fetchAuditLogs(applicationId, token);
}

export async function getAllAuditLogs(token: string) {
  return api.fetchAllAuditLogs(token);
}

export async function reviewApplication(
  applicationId: string,
  decision: "approved" | "rejected",
  remarks: string,
  token: string
) {
  return api.reviewApplication(applicationId, decision, remarks, token);
}
