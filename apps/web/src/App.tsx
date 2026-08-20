import { useEffect, useState, useTransition, type ChangeEvent } from "react";

import type { AutonomyMode, CreateOnboardingCase, OnboardingCase, WorkflowRun } from "@reviewer/shared";

import { api } from "./api.js";

const defaultCaseDraft: CreateOnboardingCase = {
  title: "Synthetic fintech contractor case",
  summary: "Synthetic onboarding case created from the UI for demo intake.",
  customerProfile: {
    customerType: "individual",
    fullName: "Iris Coleman",
    email: "iris.coleman.synthetic@example.test",
    phone: "+353 87 555 1212",
    dateOfBirth: "1991-09-15",
    nationality: "Irish",
    residencyCountry: "Ireland"
  },
  identityDetails: {
    governmentIdType: "Passport",
    governmentIdNumber: "SYN-IE-IC-2201",
    taxId: "SYN-IE-TAX-2201"
  },
  addressDetails: {
    line1: "22 River Court",
    city: "Dublin",
    postalCode: "D02 AX88",
    country: "Ireland"
  },
  economicProfile: {
    status: "self-employed",
    employerOrCompany: "Coleman Product Studio",
    title: "Contract Product Manager",
    annualIncome: 102000,
    industry: "Software"
  },
  supportingDocuments: [
    {
      id: "temp-passport",
      type: "Passport",
      reference: "UI-PASS-01",
      status: "provided",
      extractedName: "Iris Coleman",
      issuedCountry: "Ireland"
    },
    {
      id: "temp-address",
      type: "Proof of Address",
      reference: "UI-ADDR-01",
      status: "provided",
      extractedAddress: "22 River Court",
      issuedCountry: "Ireland"
    },
    {
      id: "temp-income",
      type: "Income Evidence",
      reference: "UI-INC-01",
      status: "provided",
      issuedCountry: "Ireland"
    }
  ],
  riskIndicators: [{ code: "NEW_TO_BANK", severity: "low", notes: "Synthetic new customer marker." }],
  simulation: {
    transientFailures: [],
    incompleteOutputs: []
  }
};

const autonomyModeLabels: Record<AutonomyMode, string> = {
  human_approval_required: "Human approval required",
  review_on_exception: "Review only on exception"
};

function formatDecision(decision: WorkflowRun["decision"]) {
  if (decision === "approve") {
    return "Approve";
  }

  if (decision === "reject") {
    return "Reject";
  }

  return "Refer for manual review";
}

function toCreateCasePayload(payload: unknown): CreateOnboardingCase {
  if (!payload || typeof payload !== "object") {
    throw new Error("Uploaded file does not contain a JSON object.");
  }

  const record = payload as Record<string, unknown>;
  const { id: _ignoredId, createdAt: _ignoredCreatedAt, ...rest } = record;
  return rest as CreateOnboardingCase;
}

export function App() {
  const [cases, setCases] = useState<OnboardingCase[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState<string>("");
  const [selectedMode, setSelectedMode] = useState<AutonomyMode>("human_approval_required");
  const [draft, setDraft] = useState<CreateOnboardingCase>(defaultCaseDraft);
  const [run, setRun] = useState<WorkflowRun | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;

    startTransition(() => {
      api
        .listCases()
        .then((response: { cases: OnboardingCase[] }) => {
          if (cancelled) {
            return;
          }

          setCases(response.cases);
          setSelectedCaseId((current: string) => current || response.cases[0]?.id || "");
        })
        .catch((requestError: unknown) => {
          if (!cancelled) {
            setError(requestError instanceof Error ? requestError.message : "Failed to load cases.");
          }
        });
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const selectedCase = cases.find((item: OnboardingCase) => item.id === selectedCaseId) ?? null;

  function refreshCases(preferredCaseId?: string) {
    return api.listCases().then((response: { cases: OnboardingCase[] }) => {
      setCases(response.cases);
      setSelectedCaseId(preferredCaseId ?? response.cases[0]?.id ?? "");
    });
  }

  function handleCreateCase() {
    setError(null);

    startTransition(() => {
      api
        .createCase(draft)
        .then((response: { case: OnboardingCase }) => refreshCases(response.case.id))
        .catch((requestError: unknown) => {
          setError(requestError instanceof Error ? requestError.message : "Failed to create case.");
        });
    });
  }

  function handleRunWorkflow() {
    if (!selectedCaseId) {
      setError("Select a case before starting the workflow.");
      return;
    }

    setError(null);

    startTransition(() => {
      api
        .startWorkflow({
          caseId: selectedCaseId,
          autonomyMode: selectedMode
        })
        .then((response: { run: WorkflowRun }) => {
          setRun(response.run);
        })
        .catch((requestError: unknown) => {
          setError(requestError instanceof Error ? requestError.message : "Failed to run workflow.");
        });
    });
  }

  function handleUploadCase(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setError(null);
    file
      .text()
      .then((content: string) => {
        const parsed = JSON.parse(content) as unknown;
        return api.createCase(toCreateCasePayload(parsed));
      })
      .then((response: { case: OnboardingCase }) => refreshCases(response.case.id))
      .catch((requestError: unknown) => {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Failed to upload the synthetic case."
        );
      })
      .finally(() => {
        event.target.value = "";
      });
  }

  return (
    <div className="shell">
      <header className="hero">
        <div>
          <p className="eyebrow">Technical screening prototype</p>
          <h1>Multi-Agent Onboarding Case Reviewer</h1>
          <p className="hero-copy">
            Synthetic onboarding cases move through a typed multi-agent workflow with orchestration,
            retries, traceability, and explicit human-control modes.
          </p>
        </div>
        <div className="hero-metrics">
          <div className="metric-card">
            <span>Agents</span>
            <strong>4</strong>
            <small>3 specialists + 1 supervisor synthesis step</small>
          </div>
          <div className="metric-card">
            <span>Autonomy modes</span>
            <strong>2</strong>
            <small>Approval gate or exception-only review</small>
          </div>
        </div>
      </header>

      {error ? <div className="banner error">{error}</div> : null}

      <main className="grid">
        <section className="panel case-panel">
          <div className="section-head">
            <div>
              <p className="section-kicker">Case source</p>
              <h2>Seeded synthetic cases</h2>
            </div>
            <button className="ghost-button" type="button" onClick={() => refreshCases(selectedCaseId)}>
              Refresh
            </button>
          </div>

          <div className="case-list">
            {cases.map((item) => {
              const selected = item.id === selectedCaseId;
              const highestRisk = item.riskIndicators.some((risk) => risk.severity === "high")
                ? "High risk"
                : item.riskIndicators.some((risk) => risk.severity === "medium")
                  ? "Medium risk"
                  : "Low risk";

              return (
                <button
                  key={item.id}
                  type="button"
                  className={selected ? "case-card selected" : "case-card"}
                  onClick={() => setSelectedCaseId(item.id)}
                >
                  <div className="case-card-top">
                    <h3>{item.title}</h3>
                    <span className="pill">{highestRisk}</span>
                  </div>
                  <p>{item.summary}</p>
                  <small>{item.customerProfile.fullName}</small>
                </button>
              );
            })}
          </div>

          {selectedCase ? (
            <div className="detail-card">
              <div className="detail-grid">
                <div>
                  <span>Customer</span>
                  <strong>{selectedCase.customerProfile.fullName}</strong>
                </div>
                <div>
                  <span>Profile</span>
                  <strong>{selectedCase.customerProfile.customerType}</strong>
                </div>
                <div>
                  <span>Address</span>
                  <strong>{selectedCase.addressDetails.line1}</strong>
                </div>
                <div>
                  <span>Documents</span>
                  <strong>{selectedCase.supportingDocuments.length}</strong>
                </div>
              </div>
            </div>
          ) : null}
        </section>

        <section className="panel action-panel">
          <div className="section-head">
            <div>
              <p className="section-kicker">Workflow control</p>
              <h2>Run the supervisor</h2>
            </div>
          </div>

          <div className="mode-group">
            {(Object.keys(autonomyModeLabels) as AutonomyMode[]).map((mode) => (
              <label className={selectedMode === mode ? "mode-card active" : "mode-card"} key={mode}>
                <input
                  type="radio"
                  name="autonomyMode"
                  value={mode}
                  checked={selectedMode === mode}
                  onChange={() => setSelectedMode(mode)}
                />
                <span>{autonomyModeLabels[mode]}</span>
              </label>
            ))}
          </div>

          <button className="primary-button" type="button" onClick={handleRunWorkflow} disabled={isPending}>
            {isPending ? "Running workflow..." : "Start review"}
          </button>

          <div className="create-card">
            <div className="section-head compact">
              <div>
                <p className="section-kicker">Case intake</p>
                <h2>Create a synthetic case</h2>
              </div>
            </div>

            <div className="form-grid">
              <label>
                Title
                <input
                  value={draft.title}
                  onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                />
              </label>
              <label>
                Customer name
                <input
                  value={draft.customerProfile.fullName}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      customerProfile: { ...draft.customerProfile, fullName: event.target.value }
                    })
                  }
                />
              </label>
              <label>
                Summary
                <textarea
                  value={draft.summary}
                  onChange={(event) => setDraft({ ...draft, summary: event.target.value })}
                />
              </label>
              <label>
                Add simulation
                <select
                  value={draft.simulation?.transientFailures[0] ?? "none"}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      simulation: {
                        transientFailures:
                          event.target.value === "none"
                            ? []
                            : [event.target.value as "document-completeness"],
                        incompleteOutputs: draft.simulation?.incompleteOutputs ?? []
                      }
                    })
                  }
                >
                  <option value="none">None</option>
                  <option value="document-completeness">Transient document-agent failure</option>
                </select>
              </label>
            </div>

            <button className="secondary-button" type="button" onClick={handleCreateCase} disabled={isPending}>
              Save synthetic case
            </button>

            <label className="upload-field">
              Upload synthetic case JSON
              <input type="file" accept="application/json" onChange={handleUploadCase} />
            </label>
          </div>
        </section>

        <section className="panel result-panel">
          <div className="section-head">
            <div>
              <p className="section-kicker">Decision layer</p>
              <h2>Recommendation and explainability</h2>
            </div>
          </div>

          {run ? (
            <>
              <div className="result-banner">
                <div>
                  <span>Outcome</span>
                  <strong>{formatDecision(run.decision)}</strong>
                  <p>{run.recommendation.summary}</p>
                </div>
                <div className="result-stats">
                  <div>
                    <span>Status</span>
                    <strong>{run.status}</strong>
                  </div>
                  <div>
                    <span>Confidence</span>
                    <strong>{Math.round(run.recommendation.confidence * 100)}%</strong>
                  </div>
                </div>
              </div>

              <div className="finding-grid">
                <article>
                  <h3>Document agent</h3>
                  <p>{run.findings.document?.summary ?? "No output available."}</p>
                </article>
                <article>
                  <h3>Identity agent</h3>
                  <p>{run.findings.identity?.summary ?? "No output available."}</p>
                </article>
                <article>
                  <h3>Risk agent</h3>
                  <p>{run.findings.risk?.summary ?? "No output available."}</p>
                </article>
              </div>

              <div className="reason-list">
                <h3>Why this recommendation</h3>
                {run.recommendation.reasons.map((reason) => (
                  <div className="reason-item" key={reason}>
                    {reason}
                  </div>
                ))}
              </div>

              <div className="trace-list">
                <h3>Execution trace</h3>
                {run.trace.map((step) => (
                  <div className="trace-item" key={`${step.agentId}-${step.attempt}-${step.startedAt}`}>
                    <div>
                      <strong>{step.agentId}</strong>
                      <span>
                        {step.status} on attempt {step.attempt}
                      </span>
                    </div>
                    <p>{step.outputSummary ?? step.errorMessage ?? "No output recorded."}</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="empty-state">
              <h3>No workflow run yet</h3>
              <p>Select or create a synthetic case, choose an autonomy mode, and start the review.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}