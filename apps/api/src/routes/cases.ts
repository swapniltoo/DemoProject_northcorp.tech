import { Router } from "express";
import { z } from "zod";

import { createOnboardingCaseSchema } from "@reviewer/shared";

import type { CaseRepository } from "../repositories/caseRepository.js";

export function createCaseRouter(caseRepository: CaseRepository) {
  const router = Router();

  router.get("/", (_request, response) => {
    response.json({ cases: caseRepository.listCases() });
  });

  router.get("/:caseId", (request, response) => {
    const caseData = caseRepository.getCase(request.params.caseId);

    if (!caseData) {
      response.status(404).json({ message: "Case not found." });
      return;
    }

    response.json({ case: caseData });
  });

  router.post("/", (request, response) => {
    try {
      const payload = createOnboardingCaseSchema.parse(request.body);
      const created = caseRepository.createCase(payload);
      response.status(201).json({ case: created });
    } catch (error) {
      if (error instanceof z.ZodError) {
        response.status(400).json({ message: "Invalid case payload.", issues: error.issues });
        return;
      }

      throw error;
    }
  });

  return router;
}