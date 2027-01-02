import { test, expect } from "@playwright/test";

for (const [width, height] of [
  [320, 640],
  [390, 844],
  [768, 1024],
  [1366, 768],
]) {
  test(
    "navegación completa sin desbordamientos a " + width + " px",
    async ({ page }) => {
      test.setTimeout(60000);
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      await page.setViewportSize({ width, height });
      await page.goto("./");
      await page.locator(".today").waitFor();
      await page.evaluate(() => document.fonts.ready);
      for (const name of [
        "Configuración",
        "Calendario",
        "Mis objetivos",
        "Biblioteca",
        "Guía",
        "Hoy",
      ]) {
        const label =
          name === "Configuración" ? /^(Ajustes|Configuración)$/ : name;
        const button = page
          .getByRole("button", { name: label, exact: true })
          .filter({ visible: true })
          .first();
        await button.click({ timeout: 5000 });
        await expect(page.locator("main header h1")).toHaveText(name);
        await expect(button).toHaveAttribute("aria-current", "page");
        if (name === "Configuración")
          await page
            .getByRole("button", { name: "Añadir demo ficticia" })
            .click();
        await expect.soft
          .poll(
            () =>
              page.evaluate(
                () => document.documentElement.scrollWidth - innerWidth,
              ),
            { message: name, timeout: 1500 },
          )
          .toBeLessThanOrEqual(1);
      }
      await expect(page.locator(".begin-study")).toBeInViewport();
      expect(errors).toEqual([]);
    },
  );
}
