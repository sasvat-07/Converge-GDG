import { expect, test } from "@playwright/test";
import { createAccount, expectAccessible, signIn } from "./helpers";

test("navigation works by keyboard and on small screens", async ({ page, request, isMobile }) => {
  const member = await createAccount(request, "Vic");
  await signIn(page, member.email);
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  if (isMobile) {
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    const nav = page.getByRole("navigation", { name: "Main" });
    await nav.getByRole("link", { name: "Explore" }).click();
    await expect(page).toHaveURL(/\/explore$/);
    await expect(nav).toBeHidden(); // the drawer closes (and leaves the tab order)
  } else {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
    await page.keyboard.press("g");
    await page.keyboard.press("e");
    await expect(page).toHaveURL(/\/explore$/);
    await page.keyboard.press("Control+k");
    await page.getByRole("combobox", { name: "Search pages, settings and projects" }).fill("appearance");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/settings\/appearance$/);
  }
  await expectAccessible(page);

  await page.goto("/settings/appearance");
  await page.getByLabel("Dark").check();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expectAccessible(page);

  await page.goto("/definitely-not-a-page");
  await expect(page.getByRole("heading", { name: "This page doesn't exist" })).toBeVisible();
});
