import type Database from "better-sqlite3";
import { workflowRunSchema, type WorkflowRun, type WorkflowTraceStep } from "@reviewer/shared";

export class WorkflowRepository {
  constructor(private readonly db: Database.Database) {}

  saveRun(run: WorkflowRun) {
    const parsed = workflowRunSchema.parse(run);

    const saveRunStmt = this.db.prepare(`
      INSERT INTO workflow_runs (
        id,
        case_id,
        autonomy_mode,
        status,
        decision,
        recommendation_json,
        findings_json,
        failures_json,
        trace_json,
        started_at,
        completed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const saveExecutionStmt = this.db.prepare(`
      INSERT INTO agent_executions (
        run_id,
        agent_id,
        attempt,
        status,
        started_at,
        finished_at,
        latency_ms,
        input_summary,
        output_summary,
        error_message
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const transaction = this.db.transaction(() => {
      saveRunStmt.run(
        parsed.id,
        parsed.caseId,
        parsed.autonomyMode,
        parsed.status,
        parsed.decision,
        JSON.stringify(parsed.recommendation),
        JSON.stringify(parsed.findings),
        JSON.stringify(parsed.failures),
        JSON.stringify(parsed.trace),
        parsed.startedAt,
        parsed.completedAt
      );

      for (const step of parsed.trace) {
        saveExecutionStmt.run(
          parsed.id,
          step.agentId,
          step.attempt,
          step.status,
          step.startedAt,
          step.finishedAt,
          step.latencyMs,
          step.inputSummary,
          step.outputSummary,
          step.errorMessage
        );
      }
    });

    transaction();
  }

  getRun(runId: string): WorkflowRun | null {
    const row = this.db
      .prepare("SELECT * FROM workflow_runs WHERE id = ?")
      .get(runId) as
      | {
          id: string;
          case_id: string;
          autonomy_mode: string;
          status: string;
          decision: string;
          recommendation_json: string;
          findings_json: string;
          failures_json: string;
          trace_json: string;
          started_at: string;
          completed_at: string;
        }
      | undefined;

    if (!row) {
      return null;
    }

    return workflowRunSchema.parse({
      id: row.id,
      caseId: row.case_id,
      autonomyMode: row.autonomy_mode,
      status: row.status,
      decision: row.decision,
      recommendation: JSON.parse(row.recommendation_json),
      findings: JSON.parse(row.findings_json),
      failures: JSON.parse(row.failures_json),
      trace: JSON.parse(row.trace_json) as WorkflowTraceStep[],
      startedAt: row.started_at,
      completedAt: row.completed_at
    });
  }
}