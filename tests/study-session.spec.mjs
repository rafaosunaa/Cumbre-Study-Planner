import { test, expect } from "@playwright/test";
const action = (p, name) =>
  p
    .getByRole("button", { name, exact: true })
    .filter({ visible: true })
    .first()
    .click();
test("Hoy ajusta la cabecera sin ocultar el contenido", async ({ page: p }) => {
  test.setTimeout(80000);
  await p.goto("./");
  await p.locator(".today").waitFor();
  const fits = async () => {
    for (const [width, height] of [
      [1440, 900],
      [1366, 768],
      [1280, 720],
      [1024, 768],
      [820, 660],
      [768, 1024],
      [390, 844],
      [375, 667],
      [320, 640],
      [320, 568],
    ]) {
      await p.setViewportSize({ width, height });
      await p.evaluate(() => document.fonts.ready);
      await expect(p.locator(".begin-study")).toBeInViewport({ ratio: 1 });
      const sizes = await p.evaluate(() => {
        const root = document.documentElement;
        const nav = document.querySelector("nav").getBoundingClientRect();
        const last = document
          .querySelector(".week-toggle")
          .getBoundingClientRect();
        return [
          root.scrollWidth - innerWidth,
          root.scrollHeight - innerHeight,
          nav.height ? Math.ceil(last.bottom - nav.top) : 0,
        ];
      });
      expect(
        Math.max(...sizes),
        width + "x" + height + " " + sizes,
      ).toBeLessThanOrEqual(1);
    }
  };
  await fits();
  await p.setViewportSize({ width: 1280, height: 720 });
  await action(p, "Configuración");
  await action(p, "Añadir demo ficticia");
  await action(p, "Hoy");
  await fits();
  await p.locator(".week-toggle").click();
  await expect(p.locator(".week-wood")).toBeVisible();
  await p.locator(".sessions-list summary").first().click();
  await expect(p.getByText("Test de biología").first()).toBeVisible();
});
test("Pomodoro libre contabiliza solo estudio y guarda la actividad al terminar", async ({
  page: p,
}) => {
  await p.clock.install();
  await p.goto("./");
  await action(p, "Iniciar estudio");
  await action(p, "Pomodoro");
  const walker = p.locator(".focus .walker");
  await expect(walker).toHaveClass(/walking/);
  await p.clock.fastForward(60000);
  await action(p, "Pausar");
  await expect(walker.locator('[data-pose="map"]')).toBeVisible();
  const position = await walker.evaluate((el) => el.style.left);
  expect(parseFloat(position)).toBeGreaterThan(10);
  await expect(p.locator(".camp .player")).toContainText("0 / 100 XP");
  const paused = await p.getByRole("timer").innerText();
  await p.clock.fastForward(600000);
  await expect(p.getByRole("timer")).toHaveText(paused);
  expect(await walker.evaluate((el) => el.style.left)).toBe(position);
  await action(p, "Reanudar");
  await expect(walker).toHaveClass(/walking/);
  await p.clock.fastForward(25 * 60000);
  await action(p, "Descansar");
  await expect(walker.locator('[data-pose="tea"] .steam')).toHaveCount(1);
  const atRest = await walker.evaluate((el) => el.style.left);
  await p.clock.fastForward(120000);
  expect(await walker.evaluate((el) => el.style.left)).toBe(atRest);
  await action(p, "Terminar");
  await expect(p.getByLabel("Minutos reales")).toHaveValue("25");
  await p.locator("[name=task]").fill("Límites laterales");
  await action(p, "Guardar sesión");
  await expect(p.locator("dialog")).toHaveCount(0);
  await expect(p.locator(".begin-study")).toHaveText("Iniciar estudio");
  await expect(p.locator(".player")).toContainText("35 / 100 XP");
  await p.reload();
  await p.locator(".journal summary").click();
  await expect(p.locator(".history")).toContainText("Límites laterales");
});
test("Cronómetro recupera una tarea pausada y registra solo el avance indicado", async ({
  page: p,
}) => {
  await p.clock.install();
  await p.goto("./");
  await action(p, "Configuración");
  await action(p, "Añadir demo ficticia");
  await action(p, "Hoy");
  await action(p, "Iniciar estudio");
  await p.locator(".study-picker select").selectOption({ index: 1 });
  await action(p, "Cronómetro");
  await p.clock.fastForward(125000);
  await action(p, "Cerrar");
  await p.reload();
  await action(p, "Retomar estudio");
  await expect(p.locator(".focus h2")).toContainText("ciclo celular");
  await action(p, "Reanudar");
  await p.clock.fastForward(60000);
  await action(p, "Terminar");
  await expect(p.getByLabel("Minutos reales")).toHaveValue("3");
  await p.locator("dialog [name=q]").fill("4");
  await action(p, "Guardar sesión");
  await expect(p.locator("dialog")).toHaveCount(0);
  await expect(p.locator(".now")).toContainText("páginas 5–18");
});

test("volver desde la caché del navegador no suma tiempo fuera de Cumbre", async ({
  page: p,
}) => {
  await p.clock.install();
  await p.goto("./");
  await action(p, "Iniciar estudio");
  await action(p, "Cronómetro");
  await p.clock.fastForward(120000);
  await p.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pagehide", { persisted: true }),
    ),
  );
  await p.clock.fastForward(300000);
  await p.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pageshow", { persisted: true }),
    ),
  );
  await expect(p.getByRole("timer")).toHaveText(/^02:0[0-2]$/);
  await action(p, "Reanudar");
  await p.clock.fastForward(60000);
  await expect(p.getByRole("timer")).toHaveText(/^03:0[0-2]$/);
});
test("un descanso inválido guardado no bloquea el inicio de estudio", async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    const key = "focus-quick:study";
    localStorage.setItem(
      key,
      JSON.stringify({
        key,
        minutes: -1,
        rest: true,
        start: 0,
        round: 0,
        studied: 0,
        elapsed: 0,
      }),
    );
  });
  await p.goto("./");
  await expect(p.locator(".begin-study")).toContainText("Iniciar estudio");
  await action(p, "Iniciar estudio");
  await expect(p.getByRole("button", { name: "Cronómetro" })).toBeVisible();
});
