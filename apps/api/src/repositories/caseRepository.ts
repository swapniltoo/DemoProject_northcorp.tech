import { randomUUID } from "node:crypto";

import type Database from "better-sqlite3";
import {
  createOnboardingCaseSchema,
  onboardingCaseSchema,
  type CreateOnboardingCase,
  type OnboardingCase
} from "@reviewer/shared";

export class CaseRepository {
  constructor(private readonly db: Database.Database) {}

  listCases(): OnboardingCase[] {
    const rows = this.db
      .prepare("SELECT payload_json FROM cases ORDER BY created_at DESC")
      .all() as Array<{ payload_json: string }>;

    return rows.map((row) => onboardingCaseSchema.parse(JSON.parse(row.payload_json)));
  }

  getCase(caseId: string): OnboardingCase | null {
    const row = this.db
      .prepare("SELECT payload_json FROM cases WHERE id = ?")
      .get(caseId) as { payload_json: string } | undefined;

    if (!row) {
      return null;
    }

    return onboardingCaseSchema.parse(JSON.parse(row.payload_json));
  }

  createCase(input: CreateOnboardingCase): OnboardingCase {
    const parsed = createOnboardingCaseSchema.parse(input);
    const caseData: OnboardingCase = {
      ...parsed,
      id: randomUUID(),
      createdAt: new Date().toISOString()
    };

    const highestRisk = caseData.riskIndicators.some((risk) => risk.severity === "high")
      ? "high"
      : caseData.riskIndicators.some((risk) => risk.severity === "medium")
        ? "medium"
        : "low";

    this.db
      .prepare(`
        INSERT INTO cases (
          id,
          title,
          summary,
          customer_name,
          customer_type,
          risk_band,
          created_at,
          payload_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        caseData.id,
        caseData.title,
        caseData.summary,
        caseData.customerProfile.fullName,
        caseData.customerProfile.customerType,
        highestRisk,
        caseData.createdAt,
        JSON.stringify(caseData)
      );

    return caseData;
  }
}