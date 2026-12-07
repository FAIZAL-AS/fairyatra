import { expect, test } from "@playwright/test";

test("homepage explains FairYatra and shows honest empty price states", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Know what things should cost." })).toBeVisible();
  await expect(page.getByRole("link", { name: /Check a quoted price/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Price information is on its way." })).toBeVisible();
  await expect(page.getByText("SAMPLE", { exact: true })).toHaveCount(0);
});

test("price checker handles an unconfigured destination honestly", async ({ page }) => {
  await page.goto("/check");
  await expect(page.getByRole("heading", { name: "Is this price fair?" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Check price" })).toBeDisabled();
  await expect(page.getByText(/Live destinations appear here/)).toBeVisible();
});

test("Tamil navigation is translated", async ({ page }) => {
  await page.goto("/?lang=ta");
  await expect(page.getByRole("heading", { name: "எதற்கெவ்வளவு செலவாகும் என்பதை அறியுங்கள்." })).toBeVisible();
  await expect(page.getByRole("link", { name: "ஆராய்க", exact: true })).toBeVisible();
});

test("reporting requires sign-in and admin routes redirect to authentication", async ({ page }) => {
  await page.goto("/report");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await page.goto("/admin");
  await expect(page).toHaveURL(/sign-in\?next=%2Fadmin/);
});

test("small screens keep the main actions reachable", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "Quick navigation" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Check a price/ })).toBeVisible();
});
