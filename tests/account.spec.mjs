import { readFileSync } from "node:fs";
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
  const login = await entry.innerText();
  await entry.click();
  if (login.includes("Iniciar sesión")) {
    await expect(page).toHaveURL(/#acceso$/);
    await expect(page.locator(".access-page h1")).toHaveText("Iniciar sesión");
    await page.reload();
    await expect(page.locator(".access-page")).toBeVisible();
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

test.describe("Primera visita", () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test("acceso independiente y elección de invitado", async ({ page }) => {
    await page.goto("./");
    await expect(page.locator(".app")).toBeVisible();
    if (await page.getByRole("button", { name: "Cuenta", exact: true }).count())
      return;
    await expect(page.locator(".access-page h1")).toHaveText("Iniciar sesión");
    await expect(page.locator(".login-banner small")).toHaveText(
      "Study Planner",
    );
    await expect(page.locator(".camp")).toHaveCount(0);
    await page.getByText("Seguir como invitado").click();
    await expect(page.locator(".camp")).toBeVisible();
    await page.reload();
    await expect(page.locator(".camp")).toBeVisible();
  });
});

test("la versión y el enlace de novedades coinciden con el paquete", async ({
  page,
}) => {
  const { version } = JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf8"),
  );
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto("./");
  await expect(page).toHaveTitle("Cumbre · Study Planner");
  await expect(page.locator("vite-error-overlay")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Configuración", exact: true })
    .filter({ visible: true })
    .first()
    .click();
  const panel = page.getByRole("region", { name: "Versión de Cumbre" });
  await expect(panel).toBeVisible();
  await expect(panel.locator("strong")).toHaveText(version);
  await expect(panel.getByRole("link")).toHaveAttribute(
    "href",
    "https://github.com/rafaosunaa/study-planner/releases/tag/v" + version,
  );
  expect(errors).toEqual([]);
});
