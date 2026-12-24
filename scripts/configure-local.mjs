import { readFileSync, existsSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const status = JSON.parse(readFileSync(0, "utf8"));
assert.equal(status.API_URL, "http://127.0.0.1:55321");
assert.ok(status.SERVICE_ROLE_KEY && status.ANON_KEY);
const outputs = [
  [
    "apps/api/.env",
    "apps/api/.env.example",
    "replace-with-local-service-role-key",
    status.SERVICE_ROLE_KEY,
  ],
  [
    "apps/app/.env.local",
    "apps/app/.env.example",
    "replace-with-local-anon-key",
    status.ANON_KEY,
  ],
];
for (const [path] of outputs)
  assert.ok(!existsSync(path), "Refusing to overwrite " + path);
for (const [path, template, placeholder, key] of outputs) {
  writeFileSync(
    path,
    readFileSync(template, "utf8").replace(placeholder, key),
    { flag: "wx", mode: 0o600 },
  );
}
