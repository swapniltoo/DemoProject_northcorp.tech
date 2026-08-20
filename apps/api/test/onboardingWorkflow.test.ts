import { describe, expect, it } from "vitest";

import type { OnboardingCase } from "@reviewer/shared";

import { MockReasoningProvider } from "../src/ai/provider.js";
import { OnboardingWorkflow } from "../src/workflows/onboardingWorkflow.js";

function buildCase(overrides?: Partial<OnboardingCase>): OnboardingCase {
  return {
    id: "case-test-1",
    title: "Synthetic approval scenario",
    summary: "Synthetic baseline case for orchestrator testing.",
    createdAt: new Date().toISOString(),
    customerProfile: {
      customerType: "individual",
      fullName: "Jules Hart",
      email: "jules.hart.synthetic@example.test",
      phone: "+1 555 0100",
      dateOfBirth: "1994-03-12",
      nationality: "American",
      residencyCountry: "United States"
    },
    identityDetails: {
      governmentIdType: "Passport",
      governmentIdNumber: "SYN-US-JH-001"
    },
    addressDetails: {
      line1: "10 Market Street",
      city: "Boston",
      postalCode: "02108",
      country: "United States"
    },
    economicProfile: {
      status: "employed",
      employerOrCompany: "Seabright Labs",
      title: "Analyst",
      annualIncome: 83000,
      industry: "Research"
    },
    supportingDocuments: [
      {
        id: "doc-1",
        type: "Passport",
        reference: "DOC-1",
        status: "provided",
        extractedName: "Jules Hart",
        issuedCountry: "United States"
      },
      {
        id: "doc-2",
        type: "Proof of Address",
        reference: "DOC-2",
        status: "provided",
        extractedAddress: "10 Market Street",
        issuedCountry: "United States"
      },
      {
        id: "doc-3",
        type: "Income Evidence",
        reference: "DOC-3",
        status: "provided",
        issuedCountry: "United States"
      }
    ],
    riskIndicators: [{ code: "LOW_ACTIVITY", severity: "low", notes: "Synthetic low baseline risk." }],
    ...overrides
  };
}

describe("OnboardingWorkflow", () => {
  it("approves a complete low-risk case in review-on-exception mode", async () => {
    const workflow = new OnboardingWorkflow(new MockReasoningProvider());
    const run = await workflow.run(buildCase(), "review_on_exception");

    expect(run.decision).toBe("approve");
    expect(run.status).toBe("completed");
    expect(run.failures).toHaveLength(0);
    expect(run.trace.every((step) => step.status === "succeeded")).toBe(true);
  });

  it("retries simulated failures and falls back to manual review when a specialist output stays incomplete", async () => {
    const workflow = new OnboardingWorkflow(new MockReasoningProvider());
    const run = await workflow.run(
      buildCase({
        simulation: {
          transientFailures: ["document-completeness"],
          incompleteOutputs: ["identity-consistency"]
        }
      }),
      "review_on_exception"
    );

    expect(run.decision).toBe("refer");
    expect(run.status).toBe("completed_with_exception");
    expect(run.failures.some((failure) => failure.agentId === "identity-consistency")).toBe(true);
    expect(run.trace.some((step) => step.agentId === "document-completeness" && step.status === "retried")).toBe(true);
  });
});