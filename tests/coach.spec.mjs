import { test, expect } from "@playwright/test";
test.setTimeout(120000);
test("horario escrito, temario, productividad y refuerzo", async ({
  page: p,
}) => {
  const click = (name) =>
    p
      .getByRole("button", { name, exact: true })
      .filter({ visible: true })
      .first()
      .click({ timeout: 10000 });
  const fill = (name, v) => p.locator('dialog [name="' + name + '"]').fill(v);
  await p.goto("./");
  await click("Mi horario");
  await p.getByText("Escribir mi horario").click();
  await p
    .locator(".coach textarea")
    .fill("Todos los días de 9 a 13 y de 16 a 18");
  await click("Interpretar horario");
  await expect(p.getByLabel("Dom inicio 2")).toHaveValue("16:00");
  await click("Guardar");
  await click("Universidad");
  await click("Nueva asignatura");
  await fill("name", "Cálculo");
  await click("Crear asignatura");
  await click("Añadir material");
  await p.locator("input[type=file]").setInputFiles({
    name: "Índice.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Tema 1 Límites\nTema 2 Derivadas | 90"),
  });
  await click("Guardar material");
  await click("Añadir examen");
  await fill("name", "Parcial");
  await fill(
    "date",
    new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
  );
  await p.locator(".picklist label").first().click();
  await click("Guardar examen");
  await click("Planificar por temas");
  await p
    .getByLabel("Material del examen")
    .selectOption({ label: "Índice.txt" });
  await click("Extraer temas");
  await expect(p.locator("dialog textarea")).toHaveValue(/Derivadas/);
  await p.getByLabel("Nivel educativo").selectOption({ label: "Universidad" });
  await p.getByLabel(/Seguir el orden/).check();
  await click("Calcular carga");
  await expect(p.locator("dialog")).toContainText("2 temas");
  await click("Guardar temario y plan");
  await click("Hoy");
  await click("Registrar");
  await p.locator(".scale button").nth(2).click();
  await click("Revisar redistribución");
  await expect(p.locator("dialog")).toContainText("Refuerzo previsto · 38 min");
  await click("Confirmar y reorganizar");
  await expect(p.locator("dialog")).toHaveCount(0);
  await p.reload();
  await p.locator(".insights summary").click();
  await expect(p.locator(".insights")).toContainText("3.0 de 5");
  await p.setViewportSize({ width: 390, height: 844 });
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});
test("calculadora de carga sin modificar agenda", async ({ page: p }) => {
  await p.goto("./");
  await p.getByRole("button", { name: "Calculadora de carga" }).click();
  for (const [key, value] of Object.entries({
    subjects: 2,
    total: 10,
    count: 5,
    hours: 1,
  })) {
    await p.locator('dialog [name="' + key + '"]').fill(String(value));
  }
  await p.getByLabel("Nivel educativo").selectOption({ label: "Universidad" });
  await p.getByRole("button", { name: "Comprobar carga" }).click();
  await expect(p.locator("dialog section")).toContainText("Faltan 5 h 48 min");
  await p.getByRole("button", { name: "Ajustar horario" }).click();
  await expect(p.getByLabel("Lun inicio 1")).toHaveValue("00:00");
});
