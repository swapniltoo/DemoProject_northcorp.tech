import fs from "node:fs";

import type Database from "better-sqlite3";

import { getDb } from "./client.js";
import { syntheticCases } from "../seeds/syntheticCases.js";

function applySchema(db: Database.Database) {
  const schema = fs.readFileSync(new URL("./schema.sql", import.meta.url), "utf8");
  db.exec(schema);
}

function seedCases(db: Database.Database) {
  const count = db.prepare("SELECT COUNT(*) as count FROM cases").get() as {
    count: number;
  };

  if (count.count > 0) {
    return;
  }

  const insert = db.prepare(`
    INSERT INTO cases (
      id,
      title,
      summary,
      customer_name,
      customer_type,
      risk_band,
      created_at,
      payload_json
    ) VALUES (
      @id,
      @title,
      @summary,
      @customer_name,
      @customer_type,
      @risk_band,
      @created_at,
      @payload_json
    )
  `);

  const transaction = db.transaction(() => {
    for (const item of syntheticCases) {
      const maxSeverity = item.riskIndicators.some((risk) => risk.severity === "high")
        ? "high"
        : item.riskIndicators.some((risk) => risk.severity === "medium")
          ? "medium"
          : "low";

      insert.run({
        id: item.id,
        title: item.title,
        summary: item.summary,
        customer_name: item.customerProfile.fullName,
        customer_type: item.customerProfile.customerType,
        risk_band: maxSeverity,
        created_at: item.createdAt,
        payload_json: JSON.stringify(item)
      });
    }
  });

  transaction();
}

const db = getDb();
applySchema(db);
seedCases(db);

console.log(`Database initialized at ${db.name}`);