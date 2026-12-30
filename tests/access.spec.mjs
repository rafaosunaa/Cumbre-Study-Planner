import { test, expect } from "@playwright/test";
test.use({
  baseURL:
    process.env.SITE ||
    "http://127.0.0.1:4174" + (process.env.BASE_PATH || "/Cumbre-Study-Planner/"),
});
test("Acceso obligatorio incluso con una preferencia de invitado antigua", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("cumbre:guest", "yes"));
  await page.goto("./");
  await expect(page.locator(".access-page h1")).toHaveText("Iniciar sesión");
  await expect(page.locator(".login-banner small")).toHaveText("Study Planner");
  const remember = page.getByLabel("Mantener la sesión iniciada");
  await expect(remember).not.toBeChecked();
  await remember.check();
  await expect(page.getByText(/Solo en un dispositivo/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continuar con Google" }),
  ).toBeEnabled();
  await expect(page.getByText("Seguir como invitado")).toHaveCount(0);
  await page.goto("./#guia");
  await expect(page.locator(".access-page")).toBeVisible();
  await page.reload();
  await expect(page.locator(".access-page")).toBeVisible();
  await expect(page.locator(".camp,aside,nav")).toHaveCount(0);
});
test("Un fallo de carga de Firebase no abre la agenda", async ({ page }) => {
  await page.route(/\/cloud-[^/]+\.js$/, (route) => route.abort());
  await page.goto("./");
  await expect(page.getByRole("button", { name: "Reintentar" })).toBeVisible();
  await expect(page.locator(".camp,aside,nav")).toHaveCount(0);
});
test("El acceso encaja en el móvil y respeta el movimiento reducido", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto("./#acceso");
  await page.locator(".app").waitFor();
  await expect(page.locator(".valley canvas")).toBeVisible();
  await expect(page.locator(".valley svg")).toHaveCSS("animation-name", "none");
  await expect(page.locator(".login-form button")).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".guest-link")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
