import { expect, test } from "@playwright/test";
import { createAccount, createProjectViaApi, expectAccessible, signIn } from "./helpers";

test("private projects and teammates-only profiles stay hidden from outsiders", async ({ page, request }) => {
  const owner = await createAccount(request, "Sam");
  const outsider = await createAccount(request, "Taylor");
  const secret = await createProjectViaApi(request, owner, "Stealth Startup", { visibility: "PRIVATE" });
  await request.patch("/api/me/settings", {
    headers: { Authorization: `Bearer ${owner.token}` },
    data: { profileVisibility: "TEAMMATES" },
  });

  await signIn(page, outsider.email);
  await page.goto(`/projects/${secret}`);
  await expect(page.getByRole("heading", { name: "Project not found" })).toBeVisible();
  await page.goto(`/u/${owner.userId}`);
  await expect(page.getByRole("heading", { name: "This profile isn't available" })).toBeVisible();
  await page.goto("/explore");
  await expect(page.getByText("Stealth Startup")).toBeHidden();
  const resume = await request.get(`/api/users/${owner.userId}/resume`, {
    headers: { Authorization: `Bearer ${outsider.token}` },
  });
  expect(resume.status()).toBe(404);
});

test("members can download their data and delete their account", async ({ page, request }) => {
  const member = await createAccount(request, "Uma");
  await createProjectViaApi(request, member, "Solo Project");
  await signIn(page, member.email);

  await page.goto("/settings/data");
  await expectAccessible(page);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download my data" }).click();
  expect((await download).suggestedFilename()).toMatch(/^converge-data-.*\.zip$/);

  await page.getByRole("button", { name: "Delete my account" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Delete account" })).toBeDisabled();
  await dialog.getByLabel(/to confirm/).fill(member.email);
  await dialog.getByRole("button", { name: "Delete account" }).click();
  await expect(page).toHaveURL(/\/$/);

  const login = await request.post("/auth/login", { data: { email: member.email, password: "Corr3ct-Horse-Battery" } });
  expect(login.status()).toBe(401);
});
