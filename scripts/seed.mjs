import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import assert from "node:assert/strict";

const env = parseEnv(readFileSync("apps/api/.env", "utf8"));
const origin = "http://127.0.0.1:55321";
assert.equal(
  env.SUPABASE_URL,
  origin,
  "Only the local development project may be seeded",
);
const key = env.SUPABASE_SERVICE_ROLE_KEY;
assert.ok(key);

async function request(path, body) {
  const response = await fetch(origin + path, {
    redirect: "error",
    method: body ? "POST" : "GET",
    headers: {
      apikey: key,
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=representation",
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(path + " returned " + response.status);
  return response.json();
}

const users = await request("/auth/v1/admin/users?per_page=1000");
const profiles = [];
for (const role of ["admin", "teacher", "student"]) {
  const email = role + "@example.test";
  const user =
    users.users.find((u) => u.email === email) ??
    (await request("/auth/v1/admin/users", {
      email,
      password: "Synthetic-Only-42!",
      email_confirm: true,
    }));
  profiles.push({ id: user.id, role, email, full_name: "Demo " + role });
}

await request("/rest/v1/profiles", profiles);
// Negative IDs leave generated IDs available to normal API requests.
await request("/rest/v1/courses", [
  { id: -1, title: "Demo circuits" },
  { id: -2, title: "Demo robotics" },
]);
await request("/rest/v1/class_sessions", {
  id: -1,
  course_id: -1,
  teacher_id: profiles[1].id,
  starts_at: "2030-01-10T14:00:00Z",
  ends_at: "2030-01-10T15:00:00Z",
});
for (const [table, filter, count] of [
  [
    "profiles",
    "email=in.(admin@example.test,teacher@example.test,student@example.test)",
    3,
  ],
  ["courses", "id=in.(-1,-2)", 2],
  ["class_sessions", "id=eq.-1", 1],
]) {
  const rows = await request("/rest/v1/" + table + "?select=id&" + filter);
  assert.equal(rows.length, count);
  console.log(table, rows.length, "demo rows verified");
}
