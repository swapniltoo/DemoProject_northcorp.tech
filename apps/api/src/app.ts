import express from "express";
import cors from "cors";

import { MockReasoningProvider } from "./ai/provider.js";
import { config } from "./config.js";
import { getDb } from "./db/client.js";
import "./db/init.js";
import { CaseRepository } from "./repositories/caseRepository.js";
import { WorkflowRepository } from "./repositories/workflowRepository.js";
import { createCaseRouter } from "./routes/cases.js";
import { createWorkflowRouter } from "./routes/workflows.js";
import { OnboardingWorkflow } from "./workflows/onboardingWorkflow.js";

export function createApp() {
  const db = getDb();
  const caseRepository = new CaseRepository(db);
  const workflowRepository = new WorkflowRepository(db);
  const onboardingWorkflow = new OnboardingWorkflow(new MockReasoningProvider());

  const app = express();

  app.use(
    cors({
      origin: config.webOrigin
    })
  );
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  app.use("/api/cases", createCaseRouter(caseRepository));
  app.use(
    "/api/workflow-runs",
    createWorkflowRouter(caseRepository, workflowRepository, onboardingWorkflow)
  );

  app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
    console.error(error);
    response.status(500).json({ message: "Internal server error." });
  });

  return app;
}