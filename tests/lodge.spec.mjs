import { test, expect } from "@playwright/test";
test("La portada integra la cabecera y mantiene la agenda y el menú accesibles", async ({
  page,
}) => {
  await page.goto("./");
  await page.locator(".camp").waitFor();
  await page.evaluate(() => document.fonts.ready);
  for (const width of [1344, 1040, 810, 640, 390, 320]) {
    await page.setViewportSize({ width, height: 762 });
    const result = await page.evaluate(() => {
      const box = (s) => document.querySelector(s).getBoundingClientRect();
      const header = box("header"),
        land = box(".camp .terrain"),
        menu = box(".camp-menu"),
        summary = box(".summary"),
        player = box(".camp .player");
      return {
        edges: Math.abs(land.right - innerWidth) < 1,
        clear: header.bottom <= player.top && menu.bottom <= summary.top,
        layout:
          innerWidth <= 800
            ? header.bottom <= land.top
            : header.top >= land.top && header.bottom < land.bottom,
      };
    });
    expect(result, String(width)).toEqual({
      edges: true,
      clear: true,
      layout: true,
    });
  }
});
