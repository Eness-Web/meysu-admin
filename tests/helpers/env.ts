import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

function loadEnvFile(path: string) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const i = trimmed.indexOf("=");
    if (i < 0) continue;
    const key = trimmed.slice(0, i);
    const val = trimmed.slice(i + 1);
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvFile(resolve(process.cwd(), ".env"));

export const SUPABASE_URL = process.env.NEXT_PUBLIC_DATABASE_URL || "";
export const SUPABASE_ANON = process.env.NEXT_PUBLIC_DATABASE_PUBLISHABLE_KEY || "";
export const SUPABASE_SERVICE = process.env.DATABASE_SERVICE_ROLE_KEY || "";
export const ADMIN_TOKEN = process.env.ADMIN_SECRET_TOKEN || "";
export const TEST_PASSWORD =
  process.env.TEST_OPERATOR_PASSWORD || "MeysuTest!2026";
export const TEST_MARKER = "__integration_test__";

export function requireEnv() {
  if (!SUPABASE_URL || !SUPABASE_SERVICE) {
    throw new Error(
      "NEXT_PUBLIC_DATABASE_URL ve DATABASE_SERVICE_ROLE_KEY .env içinde tanımlı olmalı"
    );
  }
}
