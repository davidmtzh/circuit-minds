import { defineConfig } from "@playwright/test";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import assert from "node:assert/strict";

const portal = parseEnv(readFileSync("apps/app/.env.local", "utf8"));
const api = parseEnv(readFileSync("apps/api/.env", "utf8"));
const local = "http://127.0.0.1:55321";
assert.equal(api.SUPABASE_URL, local);
assert.equal(portal.NEXT_PUBLIC_SUPABASE_URL, local);
assert.equal(portal.NEXT_PUBLIC_API_URL, "http://localhost:3002");

export default defineConfig({
  testDir: "./tests",
  workers: 1,
  timeout: 120000,
  expect: { timeout: 20000 },
  use: {
    baseURL: "http://localhost:3001",
    channel: process.env.PW_CHANNEL || undefined,
  },
  webServer: [
    {
      command: "npm run start",
      cwd: "apps/api",
      env: { ...api, PORT: "3002" },
      url: "http://localhost:3002/health",
      timeout: 120000,
    },
    {
      command: "npm run dev -- --webpack --hostname localhost",
      cwd: "apps/app",
      env: { ...portal, NEXT_TELEMETRY_DISABLED: "1" },
      url: "http://localhost:3001/login",
      timeout: 120000,
    },
  ],
});
