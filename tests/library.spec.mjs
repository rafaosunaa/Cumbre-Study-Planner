import { test, expect } from "@playwright/test";
test("Biblioteca: arrastrar, buscar, compartir, mover y abrir en móvil", async ({
  page: p,
}) => {
  test.setTimeout(110000);
  const click = (name) =>
    p
      .getByRole("button", { name, exact: true })
      .filter({ visible: true })
      .first()
      .click({ timeout: 12000 });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("./");
  for (const name of ["Cálculo", "Álgebra"]) {
    await click("Biblioteca");
    await click("Nueva asignatura");
    await p.locator("dialog [name=name]").fill(name);
    await click("Crear asignatura");
    await expect(p.locator(".courseTitle")).toContainText(name);
  }
  for (const name of ["Parcial A", "Parcial B"]) {
    await click("Añadir examen");
    await p.locator("dialog [name=name]").fill(name);
    await p.locator("dialog [name=date]").fill("2035-02-14");
    await click("Guardar examen");
    await expect(p.locator("dialog")).toHaveCount(0);
  }
  await click("Biblioteca");
  const folder = (name) =>
    p.locator(".lib-folders button").filter({ hasText: name }).click();
  await folder("Universidad");
  await folder("Álgebra");
  const dt = await p.evaluateHandle(() => {
    const dt = new DataTransfer();
    dt.items.add(new File(["ejemplo"], "Matríces.txt", { type: "text/plain" }));
    return dt;
  });
  await p.locator(".lib-drop").dispatchEvent("drop", { dataTransfer: dt });
  await p.locator("dialog [name=category]").selectOption("Apuntes");
  await p.locator(".picklist input").nth(0).check();
  await p.locator(".picklist input").nth(1).check();
  await click("Guardar material");
  await expect(p.locator(".lib-list article")).toContainText(
    "Parcial A, Parcial B",
  );
  await expect(p.locator(".lib-list article")).toHaveCount(1);
  await p.getByLabel("Buscar en la biblioteca").fill("matrices");
  await click("Mover");
  await p
    .getByLabel("Asignatura de destino")
    .selectOption({ label: "Universidad / Cálculo" });
  await click("Mover material");
  await click("Cancelar");
  await p.keyboard.press("Escape");
  await expect(p.locator(".lib-list article")).toContainText("Parcial B");
  await click("Mover");
  await p
    .getByLabel("Asignatura de destino")
    .selectOption({ label: "Universidad / Cálculo" });
  await click("Mover material");
  await click("Confirmar");
  await expect(p.locator(".lib-list article")).toContainText(
    "Cálculo / Apuntes",
  );
  await p.reload();
  await p.setViewportSize({ width: 320, height: 680 });
  await click("Biblioteca");
  await folder("Universidad");
  await folder("Cálculo");
  await click("Apuntes");
  await expect(p.locator(".lib-list article")).toContainText("Matríces.txt");
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await click("Editar y vincular");
  await p.locator("dialog [name=name]").fill("Matrices actualizadas");
  await click("Guardar cambios");
  await expect(p.locator(".lib-list article")).toContainText(
    "Matrices actualizadas",
  );
  expect(errors).toEqual([]);
});
