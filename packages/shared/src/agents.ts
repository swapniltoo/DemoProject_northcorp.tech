import { z } from "zod";

import {
  agentIdSchema,
  autonomyModeSchema,
  decisionSchema,
  onboardingCaseSchema,
  riskLevelSchema,
  riskSeveritySchema
} from "./domain.js";

export const executionStatusSchema = z.enum([
  "pending",
  "running",
  "succeeded",
  "failed",
  "retried",
  "partial",
  "skipped"
]);

export const documentCompletenessOutputSchema = z.object({
  summary: z.string(),
  completenessScore: z.number().min(0).max(100),
  missingDocumentTypes: z.array(z.string()),
  invalidDocuments: z.array(z.string()),
  concerns: z.array(z.string())
});

export const identityMismatchSchema = z.object({
  field: z.string(),
  expected: z.string(),
  actual: z.string(),
  severity: riskSeveritySchema
});

export const identityConsistencyOutputSchema = z.object({
  summary: z.string(),
  consistencyScore: z.number().min(0).max(100),
  matchedFields: z.array(z.string()),
  mismatches: z.array(identityMismatchSchema),
  concerns: z.array(z.string())
});

export const riskFlagSchema = z.object({
  code: z.string(),
  severity: riskSeveritySchema,
  rationale: z.string()
});

export const riskIndicatorOutputSchema = z.object({
  summary: z.string(),
  riskScore: z.number().min(0).max(100),
  riskLevel: riskLevelSchema,
  flags: z.array(riskFlagSchema),
  concerns: z.array(z.string())
});

export const agentFailureSchema = z.object({
  agentId: agentIdSchema,
  reason: z.string(),
  retryable: z.boolean(),
  attempts: z.number().int().positive()
});

export const recommendationOutputSchema = z.object({
  summary: z.string(),
  decision: decisionSchema,
  confidence: z.number().min(0).max(1),
  reasons: z.array(z.string()),
  requiresHumanReview: z.boolean(),
  suggestedActions: z.array(z.string())
});

export const documentCompletenessInputSchema = onboardingCaseSchema;

export const identityConsistencyInputSchema = z.object({
  caseData: onboardingCaseSchema,
  documentFindings: documentCompletenessOutputSchema.nullable()
});

export const riskIndicatorInputSchema = z.object({
  caseData: onboardingCaseSchema,
  documentFindings: documentCompletenessOutputSchema.nullable(),
  identityFindings: identityConsistencyOutputSchema.nullable()
});

export const recommendationInputSchema = z.object({
  caseData: onboardingCaseSchema,
  autonomyMode: autonomyModeSchema,
  documentFindings: documentCompletenessOutputSchema.nullable(),
  identityFindings: identityConsistencyOutputSchema.nullable(),
  riskFindings: riskIndicatorOutputSchema.nullable(),
  failures: z.array(agentFailureSchema)
});

export const workflowTraceStepSchema = z.object({
  agentId: agentIdSchema,
  status: executionStatusSchema,
  attempt: z.number().int().positive(),
  startedAt: z.string(),
  finishedAt: z.string().nullable(),
  latencyMs: z.number().int().nonnegative().nullable(),
  inputSummary: z.string(),
  outputSummary: z.string().nullable(),
  errorMessage: z.string().nullable()
});

export const workflowRunSchema = z.object({
  id: z.string(),
  caseId: z.string(),
  autonomyMode: autonomyModeSchema,
  status: z.enum([
    "completed",
    "awaiting_human_approval",
    "completed_with_exception"
  ]),
  decision: decisionSchema,
  recommendation: recommendationOutputSchema,
  findings: z.object({
    document: documentCompletenessOutputSchema.nullable(),
    identity: identityConsistencyOutputSchema.nullable(),
    risk: riskIndicatorOutputSchema.nullable()
  }),
  failures: z.array(agentFailureSchema),
  trace: z.array(workflowTraceStepSchema),
  startedAt: z.string(),
  completedAt: z.string()
});

export type DocumentCompletenessInput = z.infer<
  typeof documentCompletenessInputSchema
>;
export type IdentityConsistencyInput = z.infer<
  typeof identityConsistencyInputSchema
>;
export type RiskIndicatorInput = z.infer<typeof riskIndicatorInputSchema>;
export type RecommendationInput = z.infer<typeof recommendationInputSchema>;
export type DocumentCompletenessOutput = z.infer<
  typeof documentCompletenessOutputSchema
>;
export type IdentityConsistencyOutput = z.infer<
  typeof identityConsistencyOutputSchema
>;
export type RiskIndicatorOutput = z.infer<typeof riskIndicatorOutputSchema>;
export type RecommendationOutput = z.infer<typeof recommendationOutputSchema>;
export type AgentFailure = z.infer<typeof agentFailureSchema>;
export type WorkflowTraceStep = z.infer<typeof workflowTraceStepSchema>;
export type WorkflowRun = z.infer<typeof workflowRunSchema>;