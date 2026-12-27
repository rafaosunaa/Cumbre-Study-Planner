import { test, expect } from "@playwright/test";
test.setTimeout(120000);
test("travesía, sellos y vista opcional", async ({ page: p }) => {
  const click = (name) =>
    p
      .getByRole("button", { name, exact: true })
      .filter({ visible: true })
      .first()
      .click();
  await p.goto("./");
  await expect(p.locator(".journey")).toContainText("Campamento base");
  await p.evaluate(() => document.fonts.ready.then(() => true));
  await p.screenshot({ path: "test-results/trail.png" });
  await p.locator(".journey").click();
  await expect(p.locator(".passport")).toContainText("Nivel 1 · 0 XP");
  await expect(p.locator(".passport .won")).toHaveCount(0);
  await click("Cerrar");
  await p.locator(".trail-calendar button").first().click();
  await expect(p.getByLabel("Vista", { exact: true })).toHaveValue("1");
  await click("Hoy");
  await click("Configuración");
  await p.getByLabel(/Mostrar mi travesía/).uncheck();
  await expect(p.getByRole("status")).toContainText("Preferencias guardadas");
  await click("Hoy");
  await expect(p.locator(".journey")).toHaveCount(0);
  await p.reload();
  await expect(p.locator(".app")).toBeVisible();
  await expect(p.locator(".journey")).toHaveCount(0);
  await click("Configuración");
  await p.getByLabel(/Mostrar mi travesía/).check();
  await expect(p.getByRole("status")).toContainText("Preferencias guardadas");
  await click("Hoy");
  await click("Activar modo oscuro");
  for (const width of [1024, 810, 768, 390, 320]) {
    await p.setViewportSize({ width, height: 844 });
    await expect(p.locator(".journey")).toBeVisible();
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    if (width === 390 || width === 1024)
      await p.screenshot({ path: "test-results/trail-" + width + ".png" });
  }
  await p.locator(".journey").click();
  await expect(p.locator(".passport")).toBeVisible();
  expect(
    await p.locator("dialog").evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(1);
});
