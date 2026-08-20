import "dotenv/config";

import path from "node:path";
import { fileURLToPath } from "node:url";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const defaultDbPath = path.resolve(currentDir, "../data/reviewer.sqlite");

export const config = {
  port: Number(process.env.PORT ?? 4000),
  dbPath: process.env.DB_PATH ?? defaultDbPath,
  webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:5173"
};