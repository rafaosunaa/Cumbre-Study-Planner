import { test, expect } from "@playwright/test";
test.setTimeout(120000);
test("cambio de fecha sin duplicado y protección al pausar", async ({
  page,
}) => {
  const click = (name) =>
    page
      .getByRole("button", { name, exact: true })
      .filter({ visible: true })
      .first()
      .click();
  await page.goto("./");
  await click("Mis objetivos");
  const year = new Date().getFullYear() + 1;
  for (const day of ["21", "22"]) {
    await click("Calendario de academia");
    await page
      .locator("textarea")
      .fill("Tema A; 40 páginas; " + day + "/01/" + year);
    await click("Revisar calendario");
    await expect(page.locator("dialog")).toContainText(year + "-01-" + day);
    await click("Guardar y aplicar plan");
    await expect(page.locator("dialog")).toHaveCount(0);
  }
  await expect(page.locator("article")).toHaveCount(1);
  await click("Universidad");
  await click("Editar área");
  await page.locator("[name=status]").selectOption("Pausada");
  await click("Guardar");
  await expect(page.getByRole("alert")).toContainText("pendientes");
  await page.locator("[name=move]").selectOption({ label: "Oposiciones" });
  await click("Guardar");
  await click("Confirmar");
  await expect(page.locator("dialog")).toHaveCount(0);
  await click("Oposiciones");
  await expect(page.locator("article")).toHaveCount(1);
});

test("al cambiar el año se invalida la propuesta de academia", async ({
  page,
}) => {
  await page.goto("./");
  await page
    .getByRole("button", { name: "Mis objetivos", exact: true })
    .filter({ visible: true })
    .first()
    .click();
  await page.getByRole("button", { name: "Calendario de academia" }).click();
  await page.locator("dialog textarea").fill("Audio; 45 minutos; 12/04");
  await page.getByRole("button", { name: "Revisar calendario" }).click();
  await expect(
    page.getByRole("button", { name: "Guardar y aplicar plan" }),
  ).toBeVisible();
  await page.locator("dialog [name=year]").fill("2031");
  await expect(
    page.getByRole("button", { name: "Guardar y aplicar plan" }),
  ).toHaveCount(0);
});
