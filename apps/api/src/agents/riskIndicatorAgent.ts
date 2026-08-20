import {
  riskIndicatorInputSchema,
  riskIndicatorOutputSchema,
  type RiskIndicatorInput,
  type RiskIndicatorOutput
} from "@reviewer/shared";

import { WorkflowAgent, type AgentExecutionContext } from "./base.js";

const severityScoreMap = {
  low: 10,
  medium: 25,
  high: 45
} as const;

export class RiskIndicatorAgent extends WorkflowAgent<
  RiskIndicatorInput,
  RiskIndicatorOutput
> {
  constructor() {
    super(
      "risk-indicator",
      "Aggregate explicit and derived risk indicators into a single risk view.",
      riskIndicatorInputSchema,
      riskIndicatorOutputSchema
    );
  }

  protected async run(
    input: RiskIndicatorInput,
    context: AgentExecutionContext
  ): Promise<RiskIndicatorOutput> {
    const flags = input.caseData.riskIndicators.map((indicator) => ({
      code: indicator.code,
      severity: indicator.severity,
      rationale: indicator.notes
    }));

    const derivedFlags = [...flags];
    let riskScore = flags.reduce((score, flag) => score + severityScoreMap[flag.severity], 0);

    if (input.documentFindings && input.documentFindings.completenessScore < 70) {
      derivedFlags.push({
        code: "DOC_COMPLETENESS_LOW",
        severity: "medium",
        rationale: "Document completeness score fell below the operational threshold."
      });
      riskScore += 15;
    }

    if (input.identityFindings && input.identityFindings.mismatches.length > 0) {
      derivedFlags.push({
        code: "IDENTITY_MISMATCH",
        severity: input.identityFindings.mismatches.some((item) => item.severity === "high")
          ? "high"
          : "medium",
        rationale: "Identity mismatches were observed during document cross-checking."
      });
      riskScore += input.identityFindings.mismatches.some((item) => item.severity === "high")
        ? 30
        : 15;
    }

    const boundedRiskScore = Math.min(100, riskScore);
    const riskLevel =
      boundedRiskScore >= 70 ? "high" : boundedRiskScore >= 35 ? "medium" : "low";

    const concerns = derivedFlags
      .filter((flag) => flag.severity !== "low")
      .map((flag) => `${flag.code}: ${flag.rationale}`);

    const summary = await context.provider.summarize(this.id, [
      `Risk score ${boundedRiskScore} with ${riskLevel} residual risk.`,
      `${derivedFlags.length} explicit or derived risk flags are active.`,
      concerns.length > 0
        ? "Enhanced due diligence or human review may be appropriate."
        : "No escalated risk signals were observed."
    ]);

    return {
      summary,
      riskScore: boundedRiskScore,
      riskLevel,
      flags: derivedFlags,
      concerns
    };
  }
}