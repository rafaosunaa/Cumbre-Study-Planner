import { test, expect } from "@playwright/test";
test("guía accesible desde inicio, búsqueda, progreso y navegación móvil", async ({
  page: p,
}) => {
  test.setTimeout(100000);
  const click = (name) =>
    p
      .getByRole("button", { name, exact: true })
      .filter({ visible: true })
      .first()
      .click();
  await p.goto("./");
  await click("Aprender a usar la app");
  await expect(p).toHaveURL(/#guia$/);
  await expect(p.locator(".guide-start")).toContainText("0 de 4");
  await p.reload();
  await expect(p.locator(".guide-list details")).toHaveCount(18);
  await p.screenshot({ path: "test-results/guide.png" });
  await p.locator(".guide-path .suggested").click();
  await p.getByLabel("Lun inicio 1").fill("10:00");
  await p.getByLabel("Lun fin 1").fill("12:00");
  await click("Guardar");
  await expect(p.locator(".guide-start")).toContainText("1 de 4");
  const search = p.getByLabel("Buscar en la guía");
  await search.fill("movil");
  await p.getByText("Guardar una copia o cambiar de móvil").click();
  await expect(p.locator(".guide-body:visible")).toContainText("reemplaza");
  await click("Abrir configuración");
  await expect(p.getByText("Exportar copia JSON")).toBeVisible();
  await p.setViewportSize({ width: 390, height: 844 });
  await click("Guía");
  await click("Exámenes");
  await search.fill("zzzzz");
  await click("Mostrar toda la guía");
  await search.fill("fichas");
  await p.getByText("Crear y practicar fichas de repaso").click();
  await click("Activar modo oscuro");
  await expect(p.locator(".guide-body:visible")).toContainText("Guardar ronda");
  await p.screenshot({ path: "test-results/guide-mobile.png", fullPage: true });
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await click("Ir a Hoy para crear una ficha");
  await expect(p).not.toHaveURL(/#guia/);
  await expect(
    p.getByRole("heading", { name: "Hoy", exact: true }),
  ).toBeVisible();
});
