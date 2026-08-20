import { Router } from "express";
import { z } from "zod";

import { autonomyModeSchema } from "@reviewer/shared";

import type { CaseRepository } from "../repositories/caseRepository.js";
import type { WorkflowRepository } from "../repositories/workflowRepository.js";
import type { OnboardingWorkflow } from "../workflows/onboardingWorkflow.js";

const startWorkflowSchema = z.object({
  caseId: z.string(),
  autonomyMode: autonomyModeSchema
});

export function createWorkflowRouter(
  caseRepository: CaseRepository,
  workflowRepository: WorkflowRepository,
  onboardingWorkflow: OnboardingWorkflow
) {
  const router = Router();

  router.post("/", async (request, response, next) => {
    try {
      const payload = startWorkflowSchema.parse(request.body);
      const caseData = caseRepository.getCase(payload.caseId);

      if (!caseData) {
        response.status(404).json({ message: "Case not found." });
        return;
      }

      const run = await onboardingWorkflow.run(caseData, payload.autonomyMode);
      workflowRepository.saveRun(run);
      response.status(201).json({ run });
    } catch (error) {
      if (error instanceof z.ZodError) {
        response.status(400).json({ message: "Invalid workflow request.", issues: error.issues });
        return;
      }

      next(error);
    }
  });

  router.get("/:runId", (request, response) => {
    const run = workflowRepository.getRun(request.params.runId);

    if (!run) {
      response.status(404).json({ message: "Workflow run not found." });
      return;
    }

    response.json({ run });
  });

  return router;
}