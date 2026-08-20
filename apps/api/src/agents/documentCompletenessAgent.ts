import {
  documentCompletenessInputSchema,
  documentCompletenessOutputSchema,
  type DocumentCompletenessInput,
  type DocumentCompletenessOutput
} from "@reviewer/shared";

import { WorkflowAgent, type AgentExecutionContext } from "./base.js";

const requiredDocumentTypes = [
  "Passport",
  "Driver License",
  "National ID",
  "Proof of Address",
  "Income Evidence"
];

export class DocumentCompletenessAgent extends WorkflowAgent<
  DocumentCompletenessInput,
  DocumentCompletenessOutput
> {
  constructor() {
    super(
      "document-completeness",
      "Assess whether the onboarding packet is complete and legible.",
      documentCompletenessInputSchema,
      documentCompletenessOutputSchema
    );
  }

  protected async run(
    input: DocumentCompletenessInput,
    context: AgentExecutionContext
  ): Promise<DocumentCompletenessOutput> {
    const availableTypes = new Set(
      input.supportingDocuments
        .filter((document) => document.status === "provided")
        .map((document) => document.type)
    );

    const missingDocumentTypes = requiredDocumentTypes.filter((type) => {
      if (["Passport", "Driver License", "National ID"].includes(type)) {
        return !input.supportingDocuments.some(
          (document) =>
            ["Passport", "Driver License", "National ID"].includes(document.type) &&
            document.status === "provided"
        );
      }

      return !availableTypes.has(type);
    });

    const invalidDocuments = input.supportingDocuments
      .filter((document) => document.status === "expired" || document.status === "unreadable")
      .map((document) => `${document.type} is ${document.status}`);

    const concerns = [
      ...missingDocumentTypes.map((type) => `Missing required document: ${type}.`),
      ...invalidDocuments.map((item) => `Document issue: ${item}.`)
    ];

    const completenessScore = Math.max(
      0,
      100 - missingDocumentTypes.length * 20 - invalidDocuments.length * 15
    );

    const summary = await context.provider.summarize(this.id, [
      `Completeness score ${completenessScore}.`,
      missingDocumentTypes.length > 0
        ? `${missingDocumentTypes.length} required documents are missing.`
        : "All required document classes are present.",
      invalidDocuments.length > 0
        ? `${invalidDocuments.length} documents need remediation.`
        : "No unreadable or expired documents were detected."
    ]);

    return {
      summary,
      completenessScore,
      missingDocumentTypes,
      invalidDocuments,
      concerns
    };
  }
}