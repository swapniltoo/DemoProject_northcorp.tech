# Multi-Agent Onboarding Case Reviewer

Production-minded prototype for reviewing synthetic banking onboarding cases with a typed multi-agent workflow across a React frontend, Node.js API, and SQLite persistence layer.

## Quick Start

### Prerequisites

- Node.js 20 LTS or newer and npm.
- Git is optional for running the application, but required to clone the repository.

### Run Locally

```bash
git clone https://github.com/swapniltoo/DemoProject_northcorp.tech.git
cd DemoProject_northcorp.tech
npm install
copy .env.example .env
npm run db:init
npm run dev
```

Open `http://localhost:5173` in a browser. The API runs at `http://localhost:4000`.

On macOS or Linux, replace the Windows `copy` command with:

```bash
cp .env.example .env
```

The application works with the default environment values, so creating `.env` is optional unless you need to change a port, browser origin, database location, or API URL.

### Verify The Installation

```bash
npm test
npm run build
```

`npm test` runs the workflow behavior tests. `npm run build` type-checks the shared package and API, then creates an optimized frontend build.

## Architecture

- `apps/web`: React + Vite frontend for synthetic case creation, JSON upload, case selection, workflow execution, and trace inspection.
- `apps/api`: Express + TypeScript backend exposing case and workflow APIs, orchestrating specialist agents, and persisting runs to SQLite.
- `packages/shared`: Shared Zod-backed domain schemas and typed contracts for onboarding cases, agent IO, and workflow runs.

### Runtime Flow

1. The React UI loads seeded synthetic cases from the Express API.
2. A user selects, creates, or uploads a synthetic case and selects an autonomy mode.
3. The onboarding supervisor executes specialist agents in a controlled dependency sequence.
4. Typed outputs from each specialist flow into the risk and recommendation steps.
5. The API persists the run, findings, failures, and trace records in SQLite.
6. The UI displays the decision, its reasons, individual agent findings, and the full execution trace.

## Agent Responsibilities

- `DocumentCompletenessAgent`: Verifies required documents exist and flags missing, expired, or unreadable evidence.
- `IdentityConsistencyAgent`: Cross-checks declared customer identity and address details against extracted document fields.
- `RiskIndicatorAgent`: Aggregates explicit risk indicators with derived risk from prior agent outputs.
- `RecommendationAgent`: Synthesizes specialist outputs, applies autonomy policy, and produces the final recommendation.

## Workflow And Orchestration Approach

- A supervisor-style orchestrator in `apps/api/src/workflows/onboardingWorkflow.ts` runs specialist agents in a controlled sequence.
- Every agent has a typed goal, input schema, output schema, and bounded retry budget.
- Structured outputs flow between agents as explicit contracts, not as untyped blobs.
- Each execution step emits audit-ready trace data including attempt number, status, latency, input summary, output summary, and error message.
- Retryable failures and invalid structured outputs are captured explicitly; exhausted retries degrade safely to manual review.

### Autonomy Modes

| Mode | Behavior |
| --- | --- |
| `human_approval_required` | Every recommendation remains pending until a human approves it. |
| `review_on_exception` | Low-risk, complete cases can complete without a mandatory review; failures, elevated risk, or conflicting findings route to human review. |

### Recommendation Policy

| Outcome | Typical Conditions |
| --- | --- |
| `approve` | Complete evidence, consistent identity data, low risk, and no agent failures. |
| `refer` | Missing documentation, identity inconsistencies, exceptions, or failed agent retries. |
| `reject` | High-risk findings requiring compliance escalation. |

## Completed Functionality

- Synthetic case listing seeded into SQLite.
- Synthetic case creation from the UI.
- Synthetic case JSON upload from the UI.
- Workflow execution with two autonomy modes:
  - `human_approval_required`
  - `review_on_exception`
- Final recommendation outcomes:
  - `approve`
  - `reject`
  - `refer`
- Execution trace, specialist findings, and final outcome displayed in the UI.
- Persisted workflow runs and per-agent execution audit records.
- One meaningful automated test suite covering approval, retry, and exception-handling behavior.

## Demo Walkthrough

1. Start the application with `npm run dev` and open `http://localhost:5173`.
2. Select **Low-risk consultant onboarding**, choose **Review only on exception**, and click **Start review** to demonstrate an approval path.
3. Select **Address inconsistency and missing document** to demonstrate a manual-review referral caused by incomplete and inconsistent evidence.
4. Select **High-risk politically exposed synthetic scenario** to demonstrate a transient retry, incomplete-output failure handling, and a high-risk decision.
5. Inspect the recommendation reasons, specialist findings, and per-attempt execution trace in the right-hand panel.
6. Use **Create a synthetic case** or **Upload synthetic case JSON** to exercise the intake paths.

## Commands

| Command | Purpose |
| --- | --- |
| `npm install` | Install root workspace and application dependencies. |
| `npm run db:init` | Create the SQLite schema and seed the synthetic onboarding cases. Safe to run again after initial setup. |
| `npm run dev` | Start the Express API and Vite frontend together. |
| `npm test` | Run the backend workflow tests through Vitest. |
| `npm run build` | Build shared contracts, API, and frontend for production validation. |
| `npm run lint` | Type-check all workspaces without generating output. |

## Environment Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | Express API port. |
| `WEB_ORIGIN` | `http://localhost:5173` | Allowed browser origin for API CORS. |
| `DB_PATH` | `./apps/api/data/reviewer.sqlite` | SQLite database file location. |
| `VITE_API_BASE_URL` | `http://localhost:4000/api` | API base URL used by the React app. |

## API Overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | API health check. |
| `GET` | `/api/cases` | List persisted synthetic onboarding cases. |
| `GET` | `/api/cases/:caseId` | Get one case. |
| `POST` | `/api/cases` | Create a validated synthetic case. |
| `POST` | `/api/workflow-runs` | Run the supervisor workflow with `caseId` and `autonomyMode`. |
| `GET` | `/api/workflow-runs/:runId` | Retrieve a persisted workflow run and trace. |

## Setup Instructions

1. Install Node.js 20+ and npm.
2. Copy `.env.example` to `.env` if you want to override defaults.
3. Run `npm install` from the repository root.
4. Run `npm run db:init` to create and seed the SQLite database.
5. Run `npm run dev` to start both the API and frontend.
6. Open `http://localhost:5173`.

If the ports are already in use, set `PORT` and `VITE_API_BASE_URL` in `.env`; update `WEB_ORIGIN` to match the Vite URL if you also change the frontend port.

## Testing

- Run `npm test` to execute the backend workflow tests.

## Synthetic Sample Data

- Seeded examples live in `apps/api/src/seeds/syntheticCases.ts`.
- All case data is synthetic and explicitly designed for demo scenarios, including low-risk approval, manual-review escalation, and high-risk rejection.

## Database And Audit Trail

SQLite is used for a lightweight, relational demo setup. The schema is in `apps/api/src/db/schema.sql` and creates:

- `cases`: Original normalized metadata plus each case's full validated JSON payload.
- `workflow_runs`: Final decision, recommendation, specialist findings, failures, and full trace.
- `agent_executions`: Per-agent, per-attempt audit records with timing, status, output summary, and errors.

The generated database file is intentionally excluded from Git and can be recreated at any time with `npm run db:init`.

## Assumptions

- A mocked reasoning provider is acceptable for the assignment as long as the AI boundary is explicit and swappable.
- No downstream operational action is executed automatically; recommendations remain advisory.
- Supporting document extraction is simulated through synthetic structured fields rather than OCR.

## Known Limitations

- The AI provider is mocked rather than connected to a live LLM service.
- Authentication and role-based access control are not implemented.
- The frontend offers a focused demo surface rather than a full case management suite.
- Shared package changes are prebuilt before app start instead of being hot-reloaded as a separate watch process.
- Video recordings in `Demo Project Rec` are included for demonstration purposes; GitHub recommends Git LFS for files above 50 MB.

## Troubleshooting

- **`npm install` fails while building `better-sqlite3`:** Use a current Node.js LTS release, remove `node_modules` and `package-lock.json`, then run `npm install` again.
- **The UI loads but no cases appear:** Run `npm run db:init`, then restart `npm run dev`.
- **The UI cannot call the API:** Confirm the API is listening on port `4000` and that `VITE_API_BASE_URL` and `WEB_ORIGIN` match your local ports.
- **Port already in use:** Change `PORT` in `.env` and adjust `VITE_API_BASE_URL` and `WEB_ORIGIN` accordingly.

## Security Considerations

- Uses only synthetic data; no real customer or banking information is included.
- The system separates AI-generated recommendations from executable actions.
- Typed validation with Zod constrains API input and inter-agent payloads.
- Audit traces persist workflow behavior for review and incident analysis.
- Human review remains available as a hard control point.

## Productionisation Path

- Replace the mocked provider with a real LLM adapter that preserves the current typed interface.
- Add authentication, authorization, encrypted secrets handling, and tamper-evident audit storage.
- Move from SQLite to PostgreSQL with migrations and background job execution.
- Add document ingestion services, OCR, sanctions screening adapters, and richer policy engines.
- Introduce observability for agent latency, failure rates, retry counts, and model quality.

## Safer Future Autonomy

- Keep recommendations advisory while collecting offline evaluation data.
- Expand exception-only autonomy only for low-risk cohorts with stable historical performance.
- Add policy guardrails that block unsupported actions even when agent confidence is high.
- Require model provenance, confidence thresholds, and dual-control review for high-risk decisions.
- Periodically replay historic runs to detect drift before increasing automation scope.

## Notes On AI Usage

- The codebase is structured so the orchestration, typed contracts, and failure handling remain credible even with a mocked AI provider.
- The provider abstraction in `apps/api/src/ai/provider.ts` is the swappable boundary for future LLM integration.
