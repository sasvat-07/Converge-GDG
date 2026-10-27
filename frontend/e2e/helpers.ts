import AxeBuilder from "@axe-core/playwright";
import { expect, type APIRequestContext, type Page } from "@playwright/test";

export const PASSWORD = "Corr3ct-Horse-Battery";

export function uniqueEmail(prefix: string): string {
  const local = prefix.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return `${local}.${Date.now()}.${Math.floor(Math.random() * 1e6)}@e2e.test`;
}

/** No serious or critical WCAG 2.2 AA violations on the current page. */
export async function expectAccessible(page: Page) {
  await page.waitForLoadState("networkidle");
  // Entrance animations fade content in; measuring contrast mid-fade gives false failures.
  await page.waitForTimeout(400);
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== "running" || a.effect?.getTiming().iterations === Infinity),
  );
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const serious = result.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

export interface Account {
  email: string;
  token: string;
  userId: number;
}

/** Creates an account straight through the API (fast setup for multi-user journeys). */
export async function createAccount(request: APIRequestContext, name: string, email = uniqueEmail(name)): Promise<Account> {
  const response = await request.post("/auth/register", {
    data: { email, password: PASSWORD, name, availability: "HIGH" },
  });
  expect(response.status(), await response.text()).toBe(201);
  const body = await response.json();
  return { email, token: body.token, userId: body.me.user.id };
}

export async function setSkills(request: APIRequestContext, account: Account, skills: string[]) {
  const response = await request.put("/api/me/skills", {
    headers: { Authorization: `Bearer ${account.token}` },
    data: { programmingLanguages: skills },
  });
  expect(response.ok()).toBeTruthy();
}

export async function createProjectViaApi(
  request: APIRequestContext,
  owner: Account,
  title: string,
  options: { visibility?: "PUBLIC" | "PRIVATE"; skills?: string[] } = {},
): Promise<number> {
  const response = await request.post("/api/projects", {
    headers: { Authorization: `Bearer ${owner.token}` },
    data: {
      title,
      type: "WEB_APP",
      visibility: options.visibility ?? "PUBLIC",
      description: `${title}: a web app built with Python and Django`,
      requiredSkills: options.skills ?? ["Python", "Django"],
    },
  });
  expect(response.status()).toBe(201);
  return (await response.json()).id;
}

/** Signs in through the UI and skips the analytics prompt. */
export async function signIn(page: Page, email: string) {
  await page.addInitScript(() => window.localStorage.setItem("converge-analytics-consent", "denied"));
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/(dashboard|onboarding)/);
}
