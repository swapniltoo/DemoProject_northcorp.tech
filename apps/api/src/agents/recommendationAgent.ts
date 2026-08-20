import {
  recommendationInputSchema,
  recommendationOutputSchema,
  type RecommendationInput,
  type RecommendationOutput
} from "@reviewer/shared";

import { WorkflowAgent, type AgentExecutionContext } from "./base.js";

export class RecommendationAgent extends WorkflowAgent<
  RecommendationInput,
  RecommendationOutput
> {
  constructor() {
    super(
      "recommendation",
      "Combine specialized agent findings into a final onboarding recommendation.",
      recommendationInputSchema,
      recommendationOutputSchema,
      1
    );
  }

  protected async run(
    input: RecommendationInput,
    context: AgentExecutionContext
  ): Promise<RecommendationOutput> {
    const reasons: string[] = [];
    const suggestedActions: string[] = [];
    let decision: RecommendationOutput["decision"] = "refer";
    let confidence = 0.6;
    let requiresHumanReview = false;

    if (input.failures.length > 0) {
      requiresHumanReview = true;
      reasons.push(
        `One or more specialist agents failed after retry: ${input.failures
          .map((failure) => failure.agentId)
          .join(", ")}.`
      );
      suggestedActions.push("Inspect the failed agent traces and re-run after remediation.");
    }

    if (input.riskFindings?.riskLevel === "high") {
      decision = "reject";
      confidence = 0.88;
      reasons.push("Risk agent classified the case as high risk.");
      suggestedActions.push("Escalate to compliance and decline onboarding.");
    } else if (
      input.documentFindings &&
      input.identityFindings &&
      input.riskFindings &&
      input.documentFindings.completenessScore >= 85 &&
      input.identityFindings.consistencyScore >= 90 &&
      input.riskFindings.riskLevel === "low" &&
      input.failures.length === 0
    ) {
      decision = "approve";
      confidence = 0.91;
      reasons.push("All specialist agents returned strong, low-risk findings.");
      suggestedActions.push("Proceed to human sign-off or account provisioning controls.");
    } else {
      decision = input.failures.length > 0 ? "refer" : "refer";
      confidence = Math.max(confidence, 0.72);
      reasons.push("The combined findings warrant manual review before a final action.");
      suggestedActions.push("Resolve missing documents or mismatches before onboarding completes.");
    }

    if (input.autonomyMode === "human_approval_required") {
      requiresHumanReview = true;
      suggestedActions.push("Collect explicit human approval before executing any downstream action.");
    }

    const summary = await context.provider.summarize(this.id, [
      `Decision ${decision} with confidence ${confidence.toFixed(2)}.`,
      requiresHumanReview
        ? "Human intervention is still required before the workflow can conclude operationally."
        : "No mandatory human review gate remains under the selected autonomy mode.",
      reasons[0] ?? "Recommendation compiled from available specialist findings."
    ]);

    return {
      summary,
      decision,
      confidence,
      reasons,
      requiresHumanReview,
      suggestedActions
    };
  }
}