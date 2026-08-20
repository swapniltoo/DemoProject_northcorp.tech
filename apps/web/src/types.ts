import type {
  AutonomyMode,
  CreateOnboardingCase,
  OnboardingCase,
  WorkflowRun
} from "@reviewer/shared";

export interface CasesResponse {
  cases: OnboardingCase[];
}

export interface CaseResponse {
  case: OnboardingCase;
}

export interface WorkflowRunResponse {
  run: WorkflowRun;
}

export interface StartWorkflowRequest {
  caseId: string;
  autonomyMode: AutonomyMode;
}

export type CreateCaseRequest = CreateOnboardingCase;