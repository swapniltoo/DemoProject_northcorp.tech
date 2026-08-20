import { randomUUID } from "node:crypto";

import {
  workflowRunSchema,
  type AgentFailure,
  type AutonomyMode,
  type DocumentCompletenessOutput,
  type IdentityConsistencyOutput,
  type OnboardingCase,
  type RecommendationOutput,
  type RiskIndicatorOutput,
  type WorkflowTraceStep
} from "@reviewer/shared";

import type { AgentReasoningProvider } from "../ai/provider.js";
import { RetryableAgentError } from "../agents/base.js";
import { DocumentCompletenessAgent } from "../agents/documentCompletenessAgent.js";
import { IdentityConsistencyAgent } from "../agents/identityConsistencyAgent.js";
import { RecommendationAgent } from "../agents/recommendationAgent.js";
import { RiskIndicatorAgent } from "../agents/riskIndicatorAgent.js";

interface ExecuteResult<TOutput> {
  output: TOutput | null;
  failure: AgentFailure | null;
}

export class OnboardingWorkflow {
  private readonly documentAgent = new DocumentCompletenessAgent();
  private readonly identityAgent = new IdentityConsistencyAgent();
  private readonly riskAgent = new RiskIndicatorAgent();
  private readonly recommendationAgent = new RecommendationAgent();

  constructor(private readonly provider: AgentReasoningProvider) {}

  async run(caseData: OnboardingCase, autonomyMode: AutonomyMode) {
    const runId = randomUUID();
    const startedAt = new Date().toISOString();
    const trace: WorkflowTraceStep[] = [];
    const failures: AgentFailure[] = [];

    const documentResult = await this.executeAgent(
      this.documentAgent,
      caseData,
      caseData,
      trace,
      failures,
      "Case packet and supporting documents"
    );

    const identityResult = await this.executeAgent(
      this.identityAgent,
      caseData,
      {
        caseData,
        documentFindings: documentResult.output
      },
      trace,
      failures,
      "Declared profile cross-check with identity and address evidence"
    );

    const riskResult = await this.executeAgent(
      this.riskAgent,
      caseData,
      {
        caseData,
        documentFindings: documentResult.output,
        identityFindings: identityResult.output
      },
      trace,
      failures,
      "Explicit indicators plus derived risk from prior findings"
    );

    const recommendation = await this.executeRecommendation(
      caseData,
      autonomyMode,
      documentResult.output,
      identityResult.output,
      riskResult.output,
      failures,
      trace
    );

    const completedAt = new Date().toISOString();
    const status =
      autonomyMode === "human_approval_required"
        ? "awaiting_human_approval"
        : failures.length > 0 || recommendation.requiresHumanReview
          ? "completed_with_exception"
          : "completed";

    return workflowRunSchema.parse({
      id: runId,
      caseId: caseData.id,
      autonomyMode,
      status,
      decision: recommendation.decision,
      recommendation,
      findings: {
        document: documentResult.output,
        identity: identityResult.output,
        risk: riskResult.output
      },
      failures,
      trace,
      startedAt,
      completedAt
    });
  }

  private async executeAgent<TInput, TOutput extends { summary: string }>(
    agent: {
      id: AgentFailure["agentId"];
      maxAttempts: number;
      execute: (input: TInput, context: { caseData: OnboardingCase; provider: AgentReasoningProvider; attempt: number }) => Promise<TOutput>;
    },
    caseData: OnboardingCase,
    input: TInput,
    trace: WorkflowTraceStep[],
    failures: AgentFailure[],
    inputSummary: string
  ): Promise<ExecuteResult<TOutput>> {
    for (let attempt = 1; attempt <= agent.maxAttempts; attempt += 1) {
      const started = Date.now();
      const startedAt = new Date(started).toISOString();

      try {
        const output = await agent.execute(input, {
          caseData,
          provider: this.provider,
          attempt
        });

        trace.push({
          agentId: agent.id,
          status: "succeeded",
          attempt,
          startedAt,
          finishedAt: new Date().toISOString(),
          latencyMs: Date.now() - started,
          inputSummary,
          outputSummary: output.summary,
          errorMessage: null
        });

        return { output, failure: null };
      } catch (error) {
        const retryable = error instanceof RetryableAgentError;
        const isLastAttempt = attempt === agent.maxAttempts;
        const message = error instanceof Error ? error.message : "Unknown agent failure.";

        trace.push({
          agentId: agent.id,
          status: retryable && !isLastAttempt ? "retried" : "failed",
          attempt,
          startedAt,
          finishedAt: new Date().toISOString(),
          latencyMs: Date.now() - started,
          inputSummary,
          outputSummary: null,
          errorMessage: message
        });

        if (!retryable || isLastAttempt) {
          const failure: AgentFailure = {
            agentId: agent.id,
            reason: message,
            retryable,
            attempts: attempt
          };

          failures.push(failure);
          return { output: null, failure };
        }
      }
    }

    const failure: AgentFailure = {
      agentId: agent.id,
      reason: "Agent exhausted retries without returning structured output.",
      retryable: true,
      attempts: agent.maxAttempts
    };

    failures.push(failure);
    return { output: null, failure };
  }

  private async executeRecommendation(
    caseData: OnboardingCase,
    autonomyMode: AutonomyMode,
    documentFindings: DocumentCompletenessOutput | null,
    identityFindings: IdentityConsistencyOutput | null,
    riskFindings: RiskIndicatorOutput | null,
    failures: AgentFailure[],
    trace: WorkflowTraceStep[]
  ): Promise<RecommendationOutput> {
    const result = await this.executeAgent(
      this.recommendationAgent,
      caseData,
      {
        caseData,
        autonomyMode,
        documentFindings,
        identityFindings,
        riskFindings,
        failures
      },
      trace,
      failures,
      "Synthesize specialist findings into the final recommendation"
    );

    if (result.output) {
      return result.output;
    }

    return {
      summary:
        "Recommendation synthesis failed, so the workflow defaulted to manual review for safe handling.",
      decision: "refer",
      confidence: 0.2,
      reasons: ["Recommendation agent failed after the configured attempt budget."],
      requiresHumanReview: true,
      suggestedActions: ["Inspect the workflow trace and re-run once the failure cause is resolved."]
    };
  }
}