import { expect, test } from "@playwright/test";
import { createAccount, createProjectViaApi, expectAccessible, setSkills, signIn } from "./helpers";

test("an owner finds a teammate through suggestions and they join", async ({ page, request, browser }) => {
  const run = Date.now().toString(36);
  const owner = await createAccount(request, `Olivia ${run}`);
  const candidate = await createAccount(request, `Casey ${run}`);
  // A skill unique to this run, so leftovers from earlier runs can't outrank the candidate.
  const niche = `Elixir${run}`;
  await setSkills(request, candidate, ["Python", "Django", niche]);

  await signIn(page, owner.email);
  await page.goto("/projects/new");
  await expectAccessible(page);
  await page.getByLabel("Title").fill("Course Planner");
  await page.getByLabel("Description").fill("A Django web app that helps students plan courses with Python");
  const skills = page.getByLabel("Required skills");
  await skills.fill(`Python, Django, ${niche},`);
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByRole("heading", { name: "Course Planner" })).toBeVisible();
  await expectAccessible(page);

  // The ML service needs a moment to index the project; the UI says so and offers a retry.
  await page.getByRole("link", { name: "Find teammates" }).click();
  await page.getByRole("button", { name: "Show suggestions" }).click();
  await expect(async () => {
    const retry = page.getByRole("button", { name: "Try again" });
    if (await retry.isVisible()) await retry.click();
    await expect(page.getByRole("heading", { name: `Casey ${run}` })).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 45_000 });
  await expectAccessible(page);

  await page.getByRole("listitem").filter({ hasText: `Casey ${run}` }).getByRole("button", { name: "Details" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Skills you asked for that they have")).toBeVisible();
  await dialog.getByRole("button", { name: "Invite to project" }).click();
  await expect(dialog.getByRole("button", { name: "Invitation sent" })).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  // The candidate accepts from the notification bell.
  const candidatePage = await (await browser.newContext()).newPage();
  await signIn(candidatePage, candidate.email);
  await candidatePage.getByRole("button", { name: /Notifications, 1 pending/ }).click();
  await candidatePage.getByRole("dialog", { name: "Notifications" }).getByRole("button", { name: "Accept" }).click();
  await expect(candidatePage.getByText("You joined Course Planner")).toBeVisible();

  await page.reload();
  await page.getByRole("link", { name: /Team \(2\)/ }).click();
  await expect(page.getByRole("link", { name: new RegExp(`Casey ${run}`) })).toBeVisible();
});

test("invitations by e-mail can be declined, and completion prompts ratings", async ({ page, request, browser }) => {
  const owner = await createAccount(request, "Pat");
  const friend = await createAccount(request, "Quinn");
  const declining = await createAccount(request, "Riley");
  const projectId = await createProjectViaApi(request, owner, "Hackathon Bot");

  await signIn(page, owner.email);
  await page.goto(`/projects/${projectId}/team`);
  for (const invitee of [friend, declining]) {
    await page.getByLabel("E-mail address").fill(invitee.email);
    await page.getByRole("button", { name: "Send invitation" }).click();
    await expect(page.getByText(`Invitation sent to ${invitee.email}`)).toBeVisible();
  }

  const friendPage = await (await browser.newContext()).newPage();
  await signIn(friendPage, friend.email);
  await friendPage.goto("/notifications");
  await expectAccessible(friendPage);
  await friendPage.getByRole("button", { name: "Accept" }).click();
  await expect(friendPage.getByText("You joined Hackathon Bot")).toBeVisible();

  const decliningPage = await (await browser.newContext()).newPage();
  await signIn(decliningPage, declining.email);
  await decliningPage.goto(`/projects/${projectId}`);
  await expect(decliningPage.getByText(/invited you to join this project/)).toBeVisible();
  await decliningPage.getByRole("button", { name: "Decline" }).click();
  await decliningPage.goto("/notifications?view=all");
  await expect(decliningPage.getByText("Declined")).toBeVisible();

  await page.goto(`/projects/${projectId}/settings`);
  await page.getByRole("button", { name: "Mark as completed" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Mark as completed" }).click();
  await expect(page.getByText("Project completed")).toBeVisible();

  await friendPage.goto("/notifications?type=RATING");
  await expect(friendPage.getByText(/Rate Pat on Hackathon Bot/)).toBeVisible();
  await friendPage.getByRole("button", { name: "Dismiss" }).click();
  await expect(friendPage.getByText(/Rate Pat on Hackathon Bot/)).toBeHidden();
});
