import { expect, test } from "@playwright/test";
import { createAccount, expectAccessible, signIn } from "./helpers";

test("admins see matching-service health and can export resumes", async ({ page, request }) => {
  // admin@e2e.test is a bootstrap admin in compose.e2e.yml (unverified bootstrap allowed for tests).
  const existing = await request.post("/auth/login", { data: { email: "admin@e2e.test", password: "Corr3ct-Horse-Battery" } });
  if (existing.status() !== 200) await createAccount(request, "Admin", "admin@e2e.test");

  await signIn(page, "admin@e2e.test");
  await page.getByRole("link", { name: "Admin" }).click();
  await expect(page).toHaveURL(/\/settings\/admin$/);
  await expect(page.getByText("Online")).toBeVisible();
  await expectAccessible(page);

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download all resumes" }).click();
  expect((await download).suggestedFilename()).toMatch(/^resumes-.*\.zip$/);
  await page.reload();
  await expect(page.getByText("RESUME_BULK_EXPORT").first()).toBeVisible();
});
