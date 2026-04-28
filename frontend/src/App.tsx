import { useEffect, useMemo, useState } from "react";
import {
  ClipboardCheck,
  FileClock,
  FileText,
  LayoutGrid,
  ShieldCheck,
  User,
  UserCircle2
} from "lucide-react";
import {
  adminToken,
  checkEligibility,
  fetchAllAuditLogs,
  fetchApplication,
  fetchApplications,
  fetchAuditLogs,
  fetchEquivalency,
  reviewApplication,
  studentToken,
  submitApplication
} from "./api";
import { adminUser, currentStudent, programCatalog, programs } from "./data";
import type {
  AdminSection,
  AuditLogEntry,
  EligibilityResult,
  PortalMode,
  ProgramCatalogItem,
  ShiftApplication,
  StudentTab,
  SubjectEquivalency
} from "./types";

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-US", { month: "numeric", day: "numeric", year: "numeric" });
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-US", {
    month: "numeric",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function statusLabel(status: ShiftApplication["status"]) {
  switch (status) {
    case "under_review":
      return "Under Review";
    case "waitlisted":
      return "Waitlisted";
    case "awaiting_data":
      return "Awaiting Data";
    case "pending_cms_update":
      return "Pending CMS Update";
    case "approved":
      return "Approved";
    case "rejected":
      return "Rejected";
    default:
      return "Pending";
  }
}

function statusClass(status: ShiftApplication["status"]) {
  switch (status) {
    case "under_review":
      return "badge badge-blue";
    case "waitlisted":
      return "badge badge-amber";
    case "awaiting_data":
      return "badge badge-purple";
    case "approved":
      return "badge badge-green";
    case "rejected":
      return "badge badge-red";
    default:
      return "badge badge-slate";
  }
}

export function App() {
  const [portalMode, setPortalMode] = useState<PortalMode>("student");
  const [studentTab, setStudentTab] = useState<StudentTab>("eligibility");
  const [adminSection, setAdminSection] = useState<AdminSection>("applications");
  const [targetProgram, setTargetProgram] = useState("");
  const [eligibility, setEligibility] = useState<EligibilityResult | null>(null);
  const [eligibilityLoading, setEligibilityLoading] = useState(false);
  const [studentApplications, setStudentApplications] = useState<ShiftApplication[]>([]);
  const [adminApplications, setAdminApplications] = useState<ShiftApplication[]>([]);
  const [selectedApplication, setSelectedApplication] = useState<ShiftApplication | null>(null);
  const [equivalency, setEquivalency] = useState<SubjectEquivalency | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [allAuditLogs, setAllAuditLogs] = useState<AuditLogEntry[]>([]);
  const [remarks, setRemarks] = useState("");
  const [applicationForm, setApplicationForm] = useState({
    current_program: currentStudent.currentProgram,
    target_program: "",
    reason_for_shifting:
      "I have developed a stronger interest in computer science theory and algorithms through my programming courses."
  });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogDepartment, setCatalogDepartment] = useState("All Departments");
  const [selectedCatalogProgram, setSelectedCatalogProgram] = useState<ProgramCatalogItem | null>(programCatalog[0] ?? null);

  const studentAuthToken = useMemo(() => studentToken(currentStudent.id), []);
  const adminAuthToken = useMemo(() => adminToken(adminUser.id), []);
  const catalogDepartments = useMemo(
    () => ["All Departments", ...new Set(programCatalog.map((program) => program.department))],
    []
  );
  const filteredCatalogPrograms = useMemo(
    () =>
      programCatalog.filter((program) => {
        const matchesDepartment =
          catalogDepartment === "All Departments" || program.department === catalogDepartment;
        const searchValue = catalogSearch.trim().toLowerCase();
        const matchesSearch =
          searchValue.length === 0 ||
          program.code.toLowerCase().includes(searchValue) ||
          program.title.toLowerCase().includes(searchValue) ||
          program.fullLabel.toLowerCase().includes(searchValue);

        return matchesDepartment && matchesSearch;
      }),
    [catalogDepartment, catalogSearch]
  );

  useEffect(() => {
    fetchStudentApplications();
    fetchAdminApplications();
    fetchAllAdminAuditLogs();
  }, []);

  useEffect(() => {
    if (portalMode === "admin" && adminSection === "audit") {
      void fetchAllAdminAuditLogs();
    }
  }, [portalMode, adminSection]);

  useEffect(() => {
    if (portalMode === "admin" && adminApplications.length > 0 && !selectedApplication) {
      void openAdminApplication(adminApplications[0].application_id);
    }
  }, [portalMode, adminApplications, selectedApplication]);

  useEffect(() => {
    if (filteredCatalogPrograms.length === 0) {
      setSelectedCatalogProgram(null);
      return;
    }

    if (!selectedCatalogProgram) {
      setSelectedCatalogProgram(filteredCatalogPrograms[0]);
      return;
    }

    const visibleSelection = filteredCatalogPrograms.find((program) => program.code === selectedCatalogProgram.code);
    if (!visibleSelection) {
      setSelectedCatalogProgram(filteredCatalogPrograms[0]);
    }
  }, [filteredCatalogPrograms, selectedCatalogProgram]);

  async function fetchStudentApplications() {
    try {
      const response = await fetchApplications({ studentId: currentStudent.id }, studentAuthToken);
      setStudentApplications(response.data);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to load applications.");
    }
  }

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

  async function handleEligibilityCheck() {
    setEligibilityLoading(true);
    setError(null);
    setFeedback(null);
    try {
      const result = await checkEligibility(
        {
          student_id: currentStudent.id,
          current_program: currentStudent.currentProgram,
          target_program: targetProgram
        },
        studentAuthToken
      );
      setEligibility(result);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Eligibility check failed.");
    } finally {
      setEligibilityLoading(false);
    }
  }

  async function handleSubmitApplication() {
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      const response = await submitApplication(
        {
          student_id: currentStudent.id,
          student_name: currentStudent.name,
          current_program: applicationForm.current_program,
          target_program: applicationForm.target_program,
          reason_for_shifting: applicationForm.reason_for_shifting
        },
        studentAuthToken
      );

      setFeedback(`Application ${response.application.application_id} submitted successfully.`);
      setStudentTab("applications");
      await fetchStudentApplications();
      await fetchAdminApplications();
      await fetchAllAdminAuditLogs();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Application submission failed.");
    } finally {
      setSubmitting(false);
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
      await fetchStudentApplications();
      await fetchAdminApplications();
      await fetchAllAdminAuditLogs();
      await openAdminApplication(updated.application_id);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to submit review.");
    }
  }

  const adminList = adminApplications.filter((application) => application.status === "under_review" || application.status === "waitlisted" || application.status === "awaiting_data");

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <h1>IAE System</h1>
          <p>Course Shifting Module</p>
        </div>

        <div className="sidebar-group">
          <span className="sidebar-label">VIEW AS</span>
          <button className={portalMode === "student" ? "nav-button active" : "nav-button"} onClick={() => setPortalMode("student")}>
            <User size={20} />
            <span>Student Portal</span>
          </button>
          <button className={portalMode === "admin" ? "nav-button active" : "nav-button"} onClick={() => setPortalMode("admin")}>
            <ShieldCheck size={20} />
            <span>Admin Review</span>
          </button>
        </div>

        <div className="sidebar-group">
          <span className="sidebar-label">{portalMode === "student" ? "QUICK LINKS" : "ADMIN TOOLS"}</span>
          {portalMode === "student" ? (
            <>
              <button className={studentTab === "eligibility" ? "link-row selected" : "link-row"} onClick={() => setStudentTab("eligibility")}>Eligibility Checker</button>
              <button className={studentTab === "application" ? "link-row selected" : "link-row"} onClick={() => setStudentTab("application")}>Subject Equivalency</button>
              <button className={studentTab === "catalog" ? "link-row selected" : "link-row"} onClick={() => setStudentTab("catalog")}>Program Catalog</button>
            </>
          ) : (
            <>
              <button className={adminSection === "applications" ? "link-row selected" : "link-row"} onClick={() => setAdminSection("applications")}>All Applications</button>
              <button className={adminSection === "audit" ? "link-row selected" : "link-row"} onClick={() => setAdminSection("audit")}>Audit Logs</button>
              <button className={adminSection === "settings" ? "link-row selected" : "link-row"} onClick={() => setAdminSection("settings")}>System Settings</button>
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

      <main className="main-content">
        {portalMode === "student" ? (
          <>
            <header className="page-header">
              <h2>Course Shifting System</h2>
              <p>Submit and track your program transfer applications</p>
            </header>

              <div className="top-tabs">
                <button className={studentTab === "eligibility" ? "top-tab active" : "top-tab"} onClick={() => setStudentTab("eligibility")}>Eligibility Checker</button>
                <button className={studentTab === "application" ? "top-tab active" : "top-tab"} onClick={() => setStudentTab("application")}>New Application</button>
                <button className={studentTab === "applications" ? "top-tab active" : "top-tab"} onClick={() => setStudentTab("applications")}>My Applications</button>
                <button className={studentTab === "catalog" ? "top-tab active" : "top-tab"} onClick={() => setStudentTab("catalog")}>Program Catalog</button>
              </div>

            {feedback && <div className="alert success">{feedback}</div>}
            {error && <div className="alert danger">{error}</div>}

            {studentTab === "eligibility" && (
              <section className="panel">
                <h3>Eligibility Checker</h3>
                <p className="panel-copy">Check if you meet the requirements for course shifting before submitting your application.</p>

                <label className="field-label">Select Target Program <span>*</span></label>
                <select className="select-input" value={targetProgram} onChange={(event) => setTargetProgram(event.target.value)}>
                  <option value="">Choose a program to check eligibility</option>
                  {programs.map((program) => (
                    <option key={program.code} value={program.code}>{program.label}</option>
                  ))}
                </select>

                <button className="primary-button full-width" disabled={!targetProgram || eligibilityLoading} onClick={handleEligibilityCheck}>
                  {eligibilityLoading ? "Checking..." : "Check Eligibility"}
                </button>

                <div className="info-box blue">
                  <h4>What This Checker Does</h4>
                  <ul>
                    <li>Validates your GWA against the minimum requirement (2.5)</li>
                    <li>Checks for failing grades in major subjects</li>
                    <li>Verifies no outstanding financial obligations</li>
                    <li>Confirms no active academic alerts</li>
                    <li>Shows available slots in your target program</li>
                  </ul>
                </div>

                {eligibility && (
                  <div className="result-card">
                    <div className="result-header">
                      <strong>{eligibility.overall_eligible ? "Eligible to Apply" : "Needs Attention"}</strong>
                      <span className={eligibility.overall_eligible ? "badge badge-green" : "badge badge-amber"}>
                        {eligibility.overall_eligible ? "Ready" : "Review Checks"}
                      </span>
                    </div>
                    <div className="criteria-list">
                      <div><span>Minimum GWA ({eligibility.checks.minimum_gwa_required})</span><strong>{eligibility.checks.student_gwa}</strong></div>
                      <div><span>No failing grades in major subjects</span><strong>{eligibility.checks.no_failing_major ? "Pass" : "Issue"}</strong></div>
                      <div><span>No financial holds</span><strong>{eligibility.checks.no_financial_hold ? "Clear" : "Hold"}</strong></div>
                      <div><span>No academic alerts</span><strong>{eligibility.checks.no_academic_alert ? "Clear" : "Alert"}</strong></div>
                      <div><span>Available slots in target program</span><strong>{eligibility.checks.available_slots}</strong></div>
                    </div>
                  </div>
                )}
              </section>
            )}

            {studentTab === "application" && (
              <section className="panel">
                <h3>Course Shifting Application</h3>
                <p className="panel-copy">Please ensure all information is accurate. Your application will be reviewed based on your academic standing.</p>

                <div className="two-column">
                  <div>
                    <label className="field-label">Current Program <span>*</span></label>
                    <select
                      className="select-input"
                      value={applicationForm.current_program}
                      onChange={(event) => setApplicationForm((previous) => ({ ...previous, current_program: event.target.value }))}
                    >
                      {programs.map((program) => (
                        <option key={program.code} value={program.code}>{program.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Target Program <span>*</span></label>
                    <select
                      className="select-input"
                      value={applicationForm.target_program}
                      onChange={(event) => setApplicationForm((previous) => ({ ...previous, target_program: event.target.value }))}
                    >
                      <option value="">Select target program</option>
                      {programs.map((program) => (
                        <option key={program.code} value={program.code}>{program.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="info-box blue">
                  <h4>Eligibility Requirements</h4>
                  <ul>
                    <li>Minimum GWA of 2.5 required</li>
                    <li>No failing grades in major subjects</li>
                    <li>No outstanding financial obligations</li>
                    <li>Available slots in target program</li>
                  </ul>
                </div>

                <label className="field-label">Reason for Shifting <span>*</span></label>
                <textarea
                  className="text-area"
                  value={applicationForm.reason_for_shifting}
                  onChange={(event) => setApplicationForm((previous) => ({ ...previous, reason_for_shifting: event.target.value }))}
                />
                <span className="helper-copy">Minimum 50 characters</span>

                <div className="info-box gold">
                  <h4>Before You Submit</h4>
                  <p>Your application will be automatically checked against your academic records, financial status, and program capacity. You will receive a notification once your application has been reviewed.</p>
                </div>

                <div className="action-row">
                  <button
                    className="primary-button"
                    disabled={
                      submitting ||
                      !applicationForm.target_program ||
                      applicationForm.reason_for_shifting.trim().length < 50
                    }
                    onClick={handleSubmitApplication}
                  >
                    {submitting ? "Submitting..." : "Submit Application"}
                  </button>
                  <button
                    className="secondary-button"
                    onClick={() =>
                      setApplicationForm({
                        current_program: currentStudent.currentProgram,
                        target_program: "",
                        reason_for_shifting: ""
                      })
                    }
                  >
                    Clear Form
                  </button>
                </div>
              </section>
            )}

            {studentTab === "applications" && (
              <section className="application-stack">
                {studentApplications.length === 0 ? (
                  <div className="panel"><p className="panel-copy">No applications submitted yet.</p></div>
                ) : (
                  studentApplications.map((application) => (
                    <article key={application.application_id} className="application-card">
                      <div className="application-head">
                        <div>
                          <p className="application-id">Application ID: {application.application_id}</p>
                          <h4>{application.current_program} {"->"} {application.target_program}</h4>
                        </div>
                        <span className={statusClass(application.status)}>{statusLabel(application.status)}</span>
                      </div>

                      <div className="meta-grid">
                        <div><span>Submitted</span><strong>{formatDate(application.submitted_at)}</strong></div>
                        <div><span>GWA</span><strong>{application.gwa ?? "--"}</strong></div>
                        <div><span>Units Completed</span><strong>{application.units_completed ?? "--"}</strong></div>
                      </div>

                      {application.status === "waitlisted" && (
                        <>
                          <div className="inline-note warning"><FileClock size={18} /> Waitlist Position: #{application.waitlist_position ?? "-"}</div>
                          <div className="inline-note neutral">No slots currently available in target program</div>
                        </>
                      )}

                      {application.status === "awaiting_data" && (
                        <>
                          <div className="inline-note purple"><ClipboardCheck size={18} /> Waiting for SRM service</div>
                          <div className="inline-note neutral">Application queued: waiting for SRM to become available</div>
                        </>
                      )}
                    </article>
                  ))
                )}
              </section>
            )}

            {studentTab === "catalog" && (
              <section className="catalog-layout">
                <div className="catalog-sidebar">
                  <div className="catalog-sidebar-header">
                    <h3>Program Catalog</h3>
                    <input
                      className="search-input"
                      placeholder="Search programs..."
                      value={catalogSearch}
                      onChange={(event) => setCatalogSearch(event.target.value)}
                    />
                    <label className="field-label">Filter by Department</label>
                    <select
                      className="select-input"
                      value={catalogDepartment}
                      onChange={(event) => setCatalogDepartment(event.target.value)}
                    >
                      {catalogDepartments.map((department) => (
                        <option key={department} value={department}>{department}</option>
                      ))}
                    </select>
                  </div>

                  <div className="catalog-list">
                    {filteredCatalogPrograms.map((program) => (
                      <button
                        key={program.code}
                        className={selectedCatalogProgram?.code === program.code ? "catalog-card active" : "catalog-card"}
                        onClick={() => setSelectedCatalogProgram(program)}
                      >
                        <div className="catalog-card-top">
                          <div className="catalog-code-row">
                            <strong>{program.code}</strong>
                            {program.popular && <span className="mini-badge popular">Popular</span>}
                          </div>
                          <span className={program.slots === 0 ? "slot-badge none" : program.slots <= 5 ? "slot-badge low" : "slot-badge open"}>
                            {program.slots === 0 ? "No Slots" : `${program.slots} Slots`}
                          </span>
                        </div>
                        <p>{program.title}</p>
                        <small>{program.units} units</small>
                      </button>
                    ))}
                    {filteredCatalogPrograms.length === 0 && (
                      <div className="catalog-empty">No programs matched your search.</div>
                    )}
                  </div>
                </div>

                <div className="catalog-detail">
                  {selectedCatalogProgram ? (
                    <div className="catalog-detail-card">
                      <div className="catalog-detail-header">
                        <div>
                          <h3>{selectedCatalogProgram.code}</h3>
                          <p>{selectedCatalogProgram.title}</p>
                        </div>
                        <span className={selectedCatalogProgram.slots === 0 ? "slot-badge none" : selectedCatalogProgram.slots <= 5 ? "slot-badge low" : "slot-badge open"}>
                          {selectedCatalogProgram.slots === 0 ? "No Slots Available" : `${selectedCatalogProgram.slots} Slots Available`}
                        </span>
                      </div>

                      <div className="catalog-stat-grid">
                        <div><span>Department</span><strong>{selectedCatalogProgram.department}</strong></div>
                        <div><span>Total Units</span><strong>{selectedCatalogProgram.units}</strong></div>
                      </div>

                      <div className="detail-box">
                        <h4>Program Overview</h4>
                        <p>{selectedCatalogProgram.description}</p>
                      </div>

                      <div className="detail-box">
                        <h4>Academic Highlights</h4>
                        <ul className="catalog-highlights">
                          {selectedCatalogProgram.highlights.map((highlight) => (
                            <li key={highlight}>{highlight}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ) : (
                    <div className="catalog-placeholder">
                      <div className="catalog-placeholder-icon">Book</div>
                      <h3>Select a program to view details</h3>
                      <p>Browse available programs from the list on the left</p>
                    </div>
                  )}
                </div>
              </section>
            )}
          </>
        ) : (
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
        )}
      </main>
    </div>
  );
}
