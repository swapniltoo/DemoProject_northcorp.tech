# Multi-Agent Onboarding Case Reviewer

Production-minded prototype for reviewing synthetic banking onboarding cases with a typed multi-agent workflow across a React frontend, Node.js API, and SQLite persistence layer.

## Architecture

- `apps/web`: React + Vite frontend for synthetic case creation, JSON upload, case selection, workflow execution, and trace inspection.
- `apps/api`: Express + TypeScript backend exposing case and workflow APIs, orchestrating specialist agents, and persisting runs to SQLite.
- `packages/shared`: Shared Zod-backed domain schemas and typed contracts for onboarding cases, agent IO, and workflow runs.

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

## Setup Instructions

1. Install Node.js 20+ and npm.
2. Copy `.env.example` to `.env` if you want to override defaults.
3. Run `npm install` from the repository root.
4. Run `npm run db:init` to create and seed the SQLite database.
5. Run `npm run dev` to start both the API and frontend.
6. Open `http://localhost:5173`.

## Testing

- Run `npm test` to execute the backend workflow tests.

## Synthetic Sample Data

- Seeded examples live in `apps/api/src/seeds/syntheticCases.ts`.
- All case data is synthetic and explicitly designed for demo scenarios, including low-risk approval, manual-review escalation, and high-risk rejection.

## Assumptions

- A mocked reasoning provider is acceptable for the assignment as long as the AI boundary is explicit and swappable.
- No downstream operational action is executed automatically; recommendations remain advisory.
- Supporting document extraction is simulated through synthetic structured fields rather than OCR.

## Known Limitations

- The AI provider is mocked rather than connected to a live LLM service.
- Authentication and role-based access control are not implemented.
- The frontend offers a focused demo surface rather than a full case management suite.
- Shared package changes are prebuilt before app start instead of being hot-reloaded as a separate watch process.
- Meaningful git commit history was not created because no explicit instruction to create commits was given in this session.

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
