import {
  identityConsistencyInputSchema,
  identityConsistencyOutputSchema,
  type IdentityConsistencyInput,
  type IdentityConsistencyOutput
} from "@reviewer/shared";

import { WorkflowAgent, type AgentExecutionContext } from "./base.js";

export class IdentityConsistencyAgent extends WorkflowAgent<
  IdentityConsistencyInput,
  IdentityConsistencyOutput
> {
  constructor() {
    super(
      "identity-consistency",
      "Cross-check declared identity and address information against supporting documents.",
      identityConsistencyInputSchema,
      identityConsistencyOutputSchema
    );
  }

  protected async run(
    input: IdentityConsistencyInput,
    context: AgentExecutionContext
  ): Promise<IdentityConsistencyOutput> {
    const idDocument = input.caseData.supportingDocuments.find((document) =>
      ["Passport", "Driver License", "National ID"].includes(document.type)
    );

    const addressDocument = input.caseData.supportingDocuments.find(
      (document) => document.type === "Proof of Address"
    );

    const matchedFields: string[] = [];
    const mismatches: IdentityConsistencyOutput["mismatches"] = [];
    const concerns: string[] = [];

    if (idDocument?.extractedName === input.caseData.customerProfile.fullName) {
      matchedFields.push("fullName");
    } else if (idDocument?.extractedName) {
      mismatches.push({
        field: "fullName",
        expected: input.caseData.customerProfile.fullName,
        actual: idDocument.extractedName,
        severity: "high"
      });
      concerns.push("Declared customer name does not match the identity document.");
    }

    if (addressDocument?.extractedAddress === input.caseData.addressDetails.line1) {
      matchedFields.push("address.line1");
    } else if (addressDocument?.extractedAddress) {
      mismatches.push({
        field: "address.line1",
        expected: input.caseData.addressDetails.line1,
        actual: addressDocument.extractedAddress,
        severity: "medium"
      });
      concerns.push("Declared address does not match the proof of address document.");
    }

    if (input.documentFindings && input.documentFindings.missingDocumentTypes.length > 0) {
      concerns.push("Identity review is partially constrained by missing documentation.");
    }

    const consistencyScore = Math.max(0, 100 - mismatches.length * 25 - concerns.length * 5);
    const summary = await context.provider.summarize(this.id, [
      `Consistency score ${consistencyScore}.`,
      mismatches.length > 0
        ? `${mismatches.length} mismatches were found across declared and extracted data.`
        : "No mismatches were found in the reviewed fields.",
      matchedFields.length > 0
        ? `${matchedFields.length} fields matched cleanly.`
        : "No positive field matches were established."
    ]);

    return {
      summary,
      consistencyScore,
      matchedFields,
      mismatches,
      concerns
    };
  }
}