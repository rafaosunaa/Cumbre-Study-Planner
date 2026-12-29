import { test, expect } from "@playwright/test";
import { initial, blank } from "../src/model.ts";

test("Recorrido por mapas bloqueados, gesto y vuelta sin cambiar los XP", async ({
  page,
}) => {
  await page.goto("./");
  const atlas = page.locator(".atlas");
  const next = atlas.getByRole("button", { name: "Mapa siguiente" });
  const previous = atlas.getByRole("button", { name: "Mapa anterior" });
  const current = atlas.locator(".place");
  await expect(current).toContainText("Sierra del Alba");
  const player = await atlas.locator(".player").innerText();
  await expect(previous).toBeDisabled();
  await next.click();
  await expect(atlas.locator(".map-note")).toContainText("Valle de Ámbar");
  await expect(atlas.locator(".map-note")).toContainText(
    "Bloqueado · Faltan 600 XP",
  );
  await expect(atlas.locator(".walker")).toHaveCount(0);
  await next.press("ArrowRight");
  await expect(atlas.locator(".mountain-2")).toBeVisible();
  await expect(atlas.locator(".map-note")).toContainText("Cordillera Boreal");
  await expect(next).toBeDisabled();
  await next.press("Escape");
  await expect(current).toContainText("Campamento base");
  await page.setViewportSize({ width: 320, height: 680 });
  const box = await atlas.locator(".terrain").boundingBox();
  await page.mouse.move(box.x + 220, box.y + 55);
  await page.mouse.down();
  await page.mouse.move(box.x + 70, box.y + 60, { steps: 5 });
  await page.mouse.up();
  await expect(atlas.locator(".map-note")).toContainText("Bloqueado");
  await expect(page.locator("dialog")).toHaveCount(0);
  await expect(
    page.getByText("Volver a mi ruta", { exact: true }),
  ).toBeInViewport();
  await atlas.locator(".place").click();
  expect(await atlas.locator(".player").innerText()).toBe(player);
  await expect(atlas.locator(".walker")).toBeVisible();
  await expect(current).toContainText("Sierra del Alba");
});
test("Los mapas superados se pueden revisar sin alterar la ruta actual", async ({
  page,
}) => {
  const s = initial();
  const g = {
    ...blank(s.areas[0].id),
    name: "Ejemplo de geografía",
    total: 5,
    start: "2025-01-01",
  };
  s.goals.push(g);
  s.log = Array.from({ length: 5 }, (_, i) => ({
    id: "sesion" + i,
    g: g.id,
    q: 1,
    m: 120,
    date: "2025-01-0" + (i + 1),
  }));
  await page.goto("./");
  await page
    .getByRole("button", { name: "Configuración", exact: true })
    .filter({ visible: true })
    .first()
    .click();
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "ruta.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(s)),
    });
  await page.getByRole("button", { name: "Confirmar", exact: true }).click();
  await page
    .getByRole("button", { name: "Hoy", exact: true })
    .filter({ visible: true })
    .first()
    .click();
  const atlas = page.locator(".atlas");
  await expect(atlas.locator(".place")).toContainText("Valle de Ámbar");
  await expect(atlas.locator(".place")).toContainText("250 m");
  await atlas.locator(".previous").click();
  await expect(atlas.locator(".map-note")).toContainText("Superado");
  await expect(atlas.locator(".map-note")).toContainText("Sierra del Alba");
  await atlas.locator(".next").click();
  await atlas.locator(".next").click();
  await expect(atlas.locator(".map-note")).toContainText("Faltan 550 XP");
  await page.reload();
  await expect(atlas.locator(".place")).toContainText("250 m");
  await expect(atlas.locator(".player")).toContainText("Nivel 7");
});
