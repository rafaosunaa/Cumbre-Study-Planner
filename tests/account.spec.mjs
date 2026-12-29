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

test("acceso a la cuenta desde Hoy en móvil y escritorio", async ({ page }) => {
  await page.goto("./");
  const entry = page.locator("header .account-link");
  for (const width of [1440, 810, 390, 320]) {
    await page.setViewportSize({ width, height: 740 });
    await expect(entry).toBeInViewport({ ratio: 1 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await entry.click();
  if (await page.getByRole("dialog", { name: "Iniciar sesión" }).count()) {
    const remember = page.getByRole("checkbox", {
      name: "Mantener la sesión iniciada",
    });
    await expect(remember).not.toBeChecked();
    await remember.check();
    await expect(page.getByText(/Solo en un dispositivo/)).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Continuar con Google" }),
    ).toBeInViewport();
    await page.getByText("Seguir como invitado").click();
    await expect(entry).toBeVisible();
    return;
  }
  await expect(page.locator(".account h2")).toBeFocused();
  if (await page.getByRole("button", { name: "Descargar mi agenda" }).count()) {
    await expect(page.locator(".account")).toContainText(
      "aún no está habilitada",
    );
  } else {
    await expect(
      page.getByRole("button", { name: "Continuar con Google" }),
    ).toBeInViewport();
  }
});
