import { test, expect } from "@playwright/test";
test("personaje, mapa y misiones en móvil y escritorio", async ({
  page: p,
}) => {
  test.setTimeout(90000);
  await p.goto("./");
  const menu = p.locator(".camp-menu button");
  const fits = async () =>
    expect(
      await p.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll("dialog"),
        ].every((e) => e.scrollWidth <= e.clientWidth + 1),
      ),
    ).toBe(true);
  await expect(menu.first()).toBeVisible({ timeout: 15000 });
  expect(
    await p.locator(".camp .backdrop").evaluate(async (e) => {
      const img = new Image();
      img.src =
        getComputedStyle(e).backgroundImage.match(/url\("([^"]+)"\)/)[1];
      await img.decode();
      return img.naturalWidth;
    }),
  ).toBeGreaterThan(800);
  await fits();
  await p.setViewportSize({ width: 320, height: 680 });
  await fits();
  await menu.first().click();
  await p.getByLabel("Nombre del personaje").fill("Luna");
  await p.getByLabel("Compañía").selectOption("bird");
  await fits();
  await p.getByText("Guardar personaje", { exact: true }).click();
  await expect(p.locator(".player b")).toHaveText("Luna");
  await p.reload();
  await expect(p.locator(".camp .walker .pet.bird")).toBeVisible();
  await menu.nth(1).click();
  await p.locator(".route-map button").last().click();
  await expect(p.locator(".expedition")).toContainText("Vista previa");
  await fits();
  await p.keyboard.press("Escape");
  await expect(p.locator(".camp .place")).toContainText("Campamento base");
  await menu.nth(2).click();
  await expect(p.locator(".shelf button:disabled")).toHaveCount(8);
  await fits();
  await p.keyboard.press("Escape");
  await menu.nth(3).click();
  await expect(p.locator(".missions")).toBeVisible();
  await fits();
});
