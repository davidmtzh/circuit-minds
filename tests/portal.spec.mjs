import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const local = "http://127.0.0.1:55321";
const api = parseEnv(readFileSync("apps/api/.env", "utf8"));
const key = api.SUPABASE_SERVICE_ROLE_KEY;

async function removeFixture(request, path) {
  expect(api.SUPABASE_URL).toBe(local);
  const response = await request.delete(local + "/rest/v1/" + path, {
    headers: { apikey: key, Authorization: "Bearer " + key },
    maxRedirects: 0,
  });
  expect(response.ok()).toBeTruthy();
}

async function login(page, role) {
  await page.goto("/login");
  await page.getByPlaceholder("you@example.com").fill(role + "@example.test");
  await page.getByPlaceholder("Enter your password").fill("Synthetic-Only-42!");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL("/" + role);
}

test("teacher sees assigned course and logout protects the dashboard", async ({
  page,
}) => {
  await login(page, "teacher");
  await expect(
    page.getByRole("heading", { name: "Demo circuits" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL("/login");
  await page.goto("/teacher");
  await expect(page).toHaveURL("/login");
});

test("admin creates a session, enrolls and removes a student", async ({
  page,
  browser,
  request,
}) => {
  await login(page, "admin");
  await page.goto("/admin/sessions");
  await page.locator("select").selectOption({ label: "Demo robotics" });
  const times = page.locator("input[type=datetime-local]");
  await times.first().fill("2030-02-01T14:00");
  await times.last().fill("2030-02-01T15:00");
  const created = page.waitForResponse(
    (r) => r.url().endsWith("/sessions") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Create Session" }).click();
  const result = await (await created).json();
  expect(result.ok).toBe(true);
  const session = String(result.data.id);
  expect(Number.isSafeInteger(result.data.id) && result.data.id > 0).toBe(true);
  try {
    await page.goto("/admin/enrollments");
    await page
      .locator("select")
      .first()
      .selectOption({ label: "Demo student" });
    await page.locator("select").last().selectOption(session);
    await page.getByRole("button", { name: "Enroll Student" }).click();
    await expect(
      page.getByText("Student enrolled successfully."),
    ).toBeVisible();
    const student = await browser.newPage({ baseURL: "http://localhost:3001" });
    try {
      await login(student, "student");
      await expect(
        student.getByText("Demo robotics", { exact: true }),
      ).toBeVisible();
      page.once("dialog", (dialog) => dialog.accept());
      await page
        .getByRole("row")
        .filter({ hasText: "Demo student" })
        .filter({ hasText: "Demo robotics" })
        .getByRole("button", { name: "Remove" })
        .click();
      await expect(
        page.getByText("Enrollment removed successfully."),
      ).toBeVisible();
      await student.reload();
      await expect(
        student.getByText("You are not enrolled in any sessions yet."),
      ).toBeVisible();
    } finally {
      await student.close();
    }
  } finally {
    await removeFixture(request, "enrollments?session_id=eq." + session);
    await removeFixture(
      request,
      "class_sessions?id=eq." + session + "&course_id=eq.-2",
    );
  }
});
