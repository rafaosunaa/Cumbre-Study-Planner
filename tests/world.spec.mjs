import { test, expect } from "@playwright/test";
test("El cielo sigue Madrid con independencia del tema", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-06-21T12:00:00Z"));
  await page.goto("./");
  const app = page.locator(".app");
  await expect(app).toHaveAttribute("data-sky", "día", { timeout: 15000 });
  await expect(page.locator(".camp .orb")).toBeVisible();
  await page.locator(".theme-switch").click();
  await expect(app).toHaveAttribute("data-sky", "día");
  for (const [hour, phase] of [
    ["05", "amanecer"],
    ["19", "atardecer"],
    ["23", "noche"],
  ]) {
    await page.clock.setFixedTime(new Date("2026-06-21T" + hour + ":00:00Z"));
    await page.evaluate(() =>
      document.dispatchEvent(new Event("visibilitychange")),
    );
    await expect(app).toHaveAttribute("data-sky", phase);
  }
  await expect(page.locator(".camp .stars")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  for (const width of [1440, 1024, 810, 640, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll(".camp-menu button"),
        ]
          .filter((e) => e.scrollWidth > e.clientWidth + 1)
          .map((e) => [e.tagName, e.scrollWidth, e.clientWidth]),
      ),
      String(width),
    ).toEqual([]);
  }
});
