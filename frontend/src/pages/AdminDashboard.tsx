import { useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { FileClock } from "lucide-react";
import {
  adminToken,
  fetchAllAuditLogs,
  fetchApplication,
  fetchApplications,
  fetchAuditLogs,
  fetchEquivalency,
  reviewApplication
} from "../services/api";
import { adminUser } from "../constants/mockData";
import type {
  AdminSection,
  AuditLogEntry,
  ShiftApplication,
  SubjectEquivalency
} from "../types";
import { formatDate, formatDateTime } from "../utils/formatters";
import { statusClass, statusLabel } from "../utils/statusHelpers";

interface AdminDashboardContextType {
  adminSection: AdminSection;
  setAdminSection: (section: AdminSection) => void;
}

export function AdminDashboard() {
  const { adminSection, setAdminSection } = useOutletContext<AdminDashboardContextType>();
  const [adminApplications, setAdminApplications] = useState<ShiftApplication[]>([]);
  const [selectedApplication, setSelectedApplication] = useState<ShiftApplication | null>(null);
  const [equivalency, setEquivalency] = useState<SubjectEquivalency | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [allAuditLogs, setAllAuditLogs] = useState<AuditLogEntry[]>([]);
  const [remarks, setRemarks] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const adminAuthToken = useMemo(() => adminToken(adminUser.id), []);

  useEffect(() => {
    fetchAdminApplications();
    fetchAllAdminAuditLogs();
  }, []);

  useEffect(() => {
    if (adminSection === "audit") {
      void fetchAllAdminAuditLogs();
    }
  }, [adminSection]);

  useEffect(() => {
    if (adminApplications.length > 0 && !selectedApplication) {
      void openAdminApplication(adminApplications[0].application_id);
    }
  }, [adminApplications, selectedApplication]);

  async function fetchAdminApplications() {
    try {
      const response = await fetchApplications({}, adminAuthToken);
      setAdminApplications(response.data);
      if (response.data.length > 0) {
        setSelectedApplication((current) => {
          if (!current) {
            return response.data[0];
          }

          const refreshedCurrent = response.data.find(
            (application) => application.application_id === current.application_id
          );

          return refreshedCurrent ?? response.data[0];
        });
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to load admin applications.");
    }
  }

  async function fetchAllAdminAuditLogs() {
    try {
      const response = await fetchAllAuditLogs(adminAuthToken);
      setAllAuditLogs(response.data);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to load audit logs.");
    }
  }

  async function openAdminApplication(applicationId: string) {
    setError(null);
    try {
      const [application, equivalencyResponse, auditResponse] = await Promise.all([
        fetchApplication(applicationId, adminAuthToken),
        fetchEquivalency(applicationId, adminAuthToken).catch(() => null),
        fetchAuditLogs(applicationId, adminAuthToken)
      ]);

      setSelectedApplication(application);
      setEquivalency(equivalencyResponse);
      setAuditLogs(auditResponse.data);
      setRemarks(application.remarks ?? "");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to load application details.");
    }
  }

  async function handleDecision(decision: "approved" | "rejected") {
    if (!selectedApplication) {
      return;
    }

    setError(null);
    setFeedback(null);

    try {
      const updated = await reviewApplication(selectedApplication.application_id, decision, remarks, adminAuthToken);
      setSelectedApplication(updated);
      setFeedback(`Application ${updated.application_id} marked as ${decision}.`);
      await fetchAdminApplications();
      await fetchAllAdminAuditLogs();
      await openAdminApplication(updated.application_id);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to submit review.");
    }
  }

  const adminList = adminApplications.filter(
    (application) =>
      application.status === "under_review" ||
      application.status === "waitlisted" ||
      application.status === "awaiting_data"
  );

  return (
    <>
      <header className="page-header">
        <h2>Admin Review Portal</h2>
        <p>Review and process course shifting applications</p>
      </header>

      <div className="top-tabs">
        <button
          className={adminSection === "applications" ? "top-tab active" : "top-tab"}
          onClick={() => setAdminSection("applications")}
        >
          Pending Applications
        </button>
        <button
          className={adminSection === "audit" ? "top-tab active" : "top-tab"}
          onClick={() => setAdminSection("audit")}
        >
          Audit Logs
        </button>
      </div>

      {feedback && <div className="alert success">{feedback}</div>}
      {error && <div className="alert danger">{error}</div>}

      <div className="admin-layout">

      {adminSection === "audit" ? (
        <>
          <section className="admin-list">
            <div className="admin-list-header">
              <h3>Audit Timeline</h3>
              <p>{allAuditLogs.length} recorded events</p>
            </div>
            {allAuditLogs.map((entry) => (
              <button
                key={entry.id}
                className={selectedApplication?.application_id === entry.application_id ? "admin-item active" : "admin-item"}
                onClick={() => void openAdminApplication(entry.application_id)}
              >
                <strong>{entry.action}</strong>
                <span>{entry.application_id}</span>
                <small>{formatDate(entry.timestamp)}</small>
              </button>
            ))}
          </section>

          <section className="admin-detail">
            <div className="detail-box">
              <h3>Audit Logs</h3>
              <p className="panel-copy">Every application workflow event recorded by the backend appears here in reverse chronological order.</p>
              <div className="audit-list">
                {allAuditLogs.map((entry) => (
                  <div key={entry.id} className="audit-card">
                    <div className="audit-card-top">
                      <div>
                        <strong>{entry.action}</strong>
                        <span>Application ID: {entry.application_id}</span>
                      </div>
                      <span className="badge badge-slate">{entry.actor_role}</span>
                    </div>
                    <div className="audit-card-meta">
                      <div><span>Actor</span><strong>{entry.actor_id}</strong></div>
                      <div><span>Timestamp</span><strong>{formatDateTime(entry.timestamp)}</strong></div>
                    </div>
                    <pre className="audit-details">{JSON.stringify(entry.details, null, 2)}</pre>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      ) : (
        <>
          <section className="admin-list">
            <div className="admin-list-header">
              <h3>Pending Applications</h3>
              <p>{adminList.length} awaiting review</p>
            </div>
            {adminList.map((application) => (
              <button
                key={application.application_id}
                className={selectedApplication?.application_id === application.application_id ? "admin-item active" : "admin-item"}
                onClick={() => void openAdminApplication(application.application_id)}
              >
                <strong>{application.student_name}</strong>
                <span>{application.current_program} {"->"} {application.target_program}</span>
                <small>{formatDate(application.submitted_at)}</small>
              </button>
            ))}
          </section>

          <section className="admin-detail">
            {selectedApplication ? (
              <>
                <div className="warning-banner">
                  <div className="warning-icon"><FileClock size={20} /></div>
                  <div className="warning-content">
                    <div className="warning-top">
                      <strong>SLA Breach Warning - Application {selectedApplication.application_id}</strong>
                      <span className="badge badge-amber">WARNING</span>
                    </div>
                    <div className="warning-grid">
                      <div><span>Hours Pending</span><strong>48 hours</strong></div>
                      <div><span>Assigned To</span><strong>dept_head_01</strong></div>
                    </div>
                    <div className="warning-message">Reminder notification sent to assigned reviewer via U-ANAS. Escalation scheduled at 72 hours to registrar_admin.</div>
                    <small>{formatDate(selectedApplication.submitted_at)}, 4:30:00 PM</small>
                  </div>
                </div>

                <div className="detail-header">
                  <div>
                    <h2>{selectedApplication.student_name}</h2>
                    <p>Student ID: {selectedApplication.student_id} | Application ID: {selectedApplication.application_id}</p>
                  </div>
                  <span className={statusClass(selectedApplication.status)}>{statusLabel(selectedApplication.status)}</span>
                </div>

                <div className="detail-stats">
                  <div className="detail-box">
                    <h4>Program Transfer</h4>
                    <div className="transfer-grid">
                      <div><span>Current</span><strong>{selectedApplication.current_program}</strong></div>
                      <div className="transfer-arrow">{"->"}</div>
                      <div><span>Target</span><strong>{selectedApplication.target_program}</strong></div>
                    </div>
                  </div>
                  <div className="detail-box">
                    <h4>Academic Standing</h4>
                    <div className="transfer-grid">
                      <div><span>GWA</span><strong>{selectedApplication.gwa ?? "--"}</strong></div>
                      <div><span>Units</span><strong>{selectedApplication.units_completed ?? "--"}</strong></div>
                    </div>
                  </div>
                </div>

                <div className="detail-box">
                  <h3>Eligibility Check</h3>
                  <div className="check-list">
                    <div><span>Minimum GWA (2.5 required)</span><span className="check-pass">OK</span></div>
                    <div><span>No failing grades in major subjects</span><span className="check-pass">OK</span></div>
                    <div><span>No financial holds</span><span className="check-pass">OK</span></div>
                    <div><span>No academic alerts</span><span className="check-pass">OK</span></div>
                    <div><span>Available slots in target program</span><span className="check-pass">OK</span></div>
                  </div>
                </div>

                <div className="detail-box">
                  <h3>Reason for Shifting</h3>
                  <p>{selectedApplication.reason_for_shifting}</p>
                </div>

                {equivalency && (
                  <div className="detail-box">
                    <h3>Subject Equivalency</h3>
                    <div className="equivalency-grid">
                      <div>
                        <h4>Credited Subjects</h4>
                        {equivalency.credited_subjects.length > 0 ? (
                          equivalency.credited_subjects.map((subject) => (
                            <p key={`${subject.subject_code}-${subject.equivalent_to}`}>{subject.subject_code} {"->"} {subject.equivalent_to}</p>
                          ))
                        ) : (
                          <p>No direct subject credits.</p>
                        )}
                      </div>
                      <div>
                        <h4>Retake Subjects</h4>
                        {equivalency.retake_subjects.length > 0 ? (
                          equivalency.retake_subjects.map((subject) => <p key={subject}>{subject}</p>)
                        ) : (
                          <p>No retakes required.</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="detail-box">
                  <h3>Reviewer Remarks</h3>
                  <textarea className="text-area" placeholder="Add notes or conditions for this application..." value={remarks} onChange={(event) => setRemarks(event.target.value)} />
                  <div className="action-row">
                    <button className="primary-button" onClick={() => void handleDecision("approved")}>Approve Application</button>
                    <button className="danger-button" onClick={() => void handleDecision("rejected")}>Reject Application</button>
                  </div>
                </div>
              </>
            ) : (
              <div className="panel"><p className="panel-copy">Select an application to review.</p></div>
            )}
          </section>
        </>
      )}
      </div>
    </>
  );
}
