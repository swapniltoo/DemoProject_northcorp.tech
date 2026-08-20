import { z } from "zod";

export const autonomyModeSchema = z.enum([
  "human_approval_required",
  "review_on_exception"
]);

export const decisionSchema = z.enum(["approve", "reject", "refer"]);

export const customerTypeSchema = z.enum(["individual", "company"]);

export const documentStatusSchema = z.enum([
  "provided",
  "missing",
  "expired",
  "unreadable"
]);

export const riskSeveritySchema = z.enum(["low", "medium", "high"]);

export const riskLevelSchema = z.enum(["low", "medium", "high"]);

export const agentIdSchema = z.enum([
  "document-completeness",
  "identity-consistency",
  "risk-indicator",
  "recommendation"
]);

export const supportingDocumentSchema = z.object({
  id: z.string(),
  type: z.string(),
  reference: z.string(),
  status: documentStatusSchema,
  extractedName: z.string().optional(),
  extractedAddress: z.string().optional(),
  issuedCountry: z.string().optional()
});

export const riskIndicatorSchema = z.object({
  code: z.string(),
  severity: riskSeveritySchema,
  notes: z.string()
});

export const customerProfileSchema = z.object({
  customerType: customerTypeSchema,
  fullName: z.string(),
  email: z.string().email(),
  phone: z.string(),
  dateOfBirth: z.string(),
  nationality: z.string(),
  residencyCountry: z.string()
});

export const identityDetailsSchema = z.object({
  governmentIdType: z.string(),
  governmentIdNumber: z.string(),
  taxId: z.string().optional()
});

export const addressDetailsSchema = z.object({
  line1: z.string(),
  city: z.string(),
  postalCode: z.string(),
  country: z.string()
});

export const economicProfileSchema = z.object({
  status: z.enum(["employed", "self-employed", "director", "student"]),
  employerOrCompany: z.string(),
  title: z.string(),
  annualIncome: z.number().nonnegative(),
  industry: z.string()
});

export const simulationDirectivesSchema = z
  .object({
    transientFailures: z.array(agentIdSchema).default([]),
    incompleteOutputs: z.array(agentIdSchema).default([])
  })
  .default({ transientFailures: [], incompleteOutputs: [] });

export const onboardingCaseSchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string(),
  createdAt: z.string(),
  customerProfile: customerProfileSchema,
  identityDetails: identityDetailsSchema,
  addressDetails: addressDetailsSchema,
  economicProfile: economicProfileSchema,
  supportingDocuments: z.array(supportingDocumentSchema),
  riskIndicators: z.array(riskIndicatorSchema),
  simulation: simulationDirectivesSchema.optional()
});

export const createOnboardingCaseSchema = onboardingCaseSchema.omit({
  id: true,
  createdAt: true
});

export type AutonomyMode = z.infer<typeof autonomyModeSchema>;
export type Decision = z.infer<typeof decisionSchema>;
export type AgentId = z.infer<typeof agentIdSchema>;
export type CustomerProfile = z.infer<typeof customerProfileSchema>;
export type IdentityDetails = z.infer<typeof identityDetailsSchema>;
export type AddressDetails = z.infer<typeof addressDetailsSchema>;
export type EconomicProfile = z.infer<typeof economicProfileSchema>;
export type SupportingDocument = z.infer<typeof supportingDocumentSchema>;
export type RiskIndicator = z.infer<typeof riskIndicatorSchema>;
export type OnboardingCase = z.infer<typeof onboardingCaseSchema>;
export type CreateOnboardingCase = z.infer<typeof createOnboardingCaseSchema>;