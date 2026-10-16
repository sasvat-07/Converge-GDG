import { expect, test } from "@playwright/test";
import { fileURLToPath } from "node:url";
import { expectAccessible, PASSWORD, uniqueEmail } from "./helpers";

test("a new member signs up, uploads a resume and reviews the parsed skills", async ({ page }) => {
  const email = uniqueEmail("erin");
  await page.goto("/");
  await expectAccessible(page);
  await page.getByRole("button", { name: "No thanks" }).click();
  await page.getByRole("link", { name: "Get started" }).first().click();

  await expectAccessible(page);
  await page.getByLabel("Full name").fill("Erin Example");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByLabel("Department").fill("Computer Science");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL(/\/onboarding$/);
  await expect(page.getByRole("heading", { name: "Your resume" })).toBeVisible();
  await expectAccessible(page);
  await page.locator('input[type="file"]').setInputFiles(fileURLToPath(new URL("./fixtures/resume.pdf", import.meta.url)));
  await expect(page.getByText("Resume uploaded")).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();

  // The (stubbed) AI parse finishes and the extracted skills become editable.
  const languages = page.getByLabel("Programming languages");
  await expect(languages).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("button", { name: "Remove Python" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove Django" })).toBeVisible();
  await languages.fill("Go");
  await languages.press("Enter");
  await page.getByRole("button", { name: "Save skills" }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Erin");
  await expectAccessible(page);

  await page.goto("/profile");
  await expect(page.getByText("Go", { exact: true })).toBeVisible();
  await expect(page.getByText("Course planner")).toBeVisible();
  await expectAccessible(page);
});
