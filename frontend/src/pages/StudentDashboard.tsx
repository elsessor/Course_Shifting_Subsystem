import { useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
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
  checkEligibility,
  fetchAllAuditLogs,
  fetchApplication,
  fetchApplications,
  fetchAuditLogs,
  fetchEquivalency,
  submitApplication,
  studentToken
} from "../services/api";
import { currentStudent, programCatalog, programs } from "../constants/mockData";
import type {
  AuditLogEntry,
  EligibilityResult,
  ProgramCatalogItem,
  ShiftApplication,
  SubjectEquivalency
} from "../types";
import { formatDate, formatDateTime } from "../utils/formatters";
import { statusClass, statusLabel } from "../utils/statusHelpers";

export function StudentDashboard() {
  const { studentTab, setStudentTab } = useOutletContext<{ studentTab: any; setStudentTab: any }>();
  const [targetProgram, setTargetProgram] = useState("");
  const [eligibility, setEligibility] = useState<EligibilityResult | null>(null);
  const [eligibilityLoading, setEligibilityLoading] = useState(false);
  const [studentApplications, setStudentApplications] = useState<ShiftApplication[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogDepartment, setCatalogDepartment] = useState("All Departments");
  const [selectedCatalogProgram, setSelectedCatalogProgram] = useState<ProgramCatalogItem | null>(programCatalog[0] ?? null);
  const [applicationForm, setApplicationForm] = useState({
    current_program: currentStudent.currentProgram,
    target_program: "",
    reason_for_shifting:
      "I have developed a stronger interest in computer science theory and algorithms through my programming courses."
  });

  const studentAuthToken = useMemo(() => studentToken(currentStudent.id), []);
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
  }, []);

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
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Application submission failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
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
  );
}
