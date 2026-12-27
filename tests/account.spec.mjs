import { test, expect } from "@playwright/test";
test("la cuenta local no exige Google ni envía documentos", async ({
  page,
}) => {
  const requests = [];
  page.on("request", (r) => {
    if (/(firestore|drive)\.googleapis\.com/.test(r.url()))
      requests.push(r.url());
  });
  await page.goto("./");
  await page
    .getByRole("button", { name: "Configuración", exact: true })
    .filter({ visible: true })
    .first()
    .click();
  await expect(page.locator(".account")).toContainText("Modo invitado");
  await expect(page.locator(".account")).toContainText(
    "Solo en este navegador",
  );
  await expect(page.getByText("Exportar copia JSON")).toBeVisible();
  const backup = page.getByRole("button", { name: "Descargar mi agenda" });
  if (await backup.count()) {
    const file = page.waitForEvent("download");
    await backup.click();
    expect((await file).suggestedFilename()).toMatch(/^Cumbre-.*\.json$/);
  }
  expect(requests).toEqual([]);
});
