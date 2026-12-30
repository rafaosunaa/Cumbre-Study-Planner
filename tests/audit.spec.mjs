import { test, expect } from "@playwright/test";
import { initial, blank, today, add } from "../src/domain/model.ts";
const click = (p, name) =>
  p
    .getByRole("button", { name, exact: true })
    .filter({ visible: true })
    .first()
    .click();
function agenda() {
  const s = initial();
  s.goals.push({ ...blank(s.areas[0].id), name: "Actividad", total: 2 });
  return s;
}
async function restore(p, s) {
  await click(p, "Configuración");
  await p.locator("input[type=file]").setInputFiles({
    name: "ejemplo.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(s)),
  });
  await click(p, "Confirmar");
  await expect(p.locator(".notice")).toBeVisible();
  await click(p, "Hoy");
}
test("Hoy cambia al volver de medianoche en Madrid sin perder la selección de Calendario", async ({
  page: p,
}) => {
  await p.clock.setFixedTime(new Date("2026-03-28T22:59:00Z"));
  await p.goto("./");
  await expect(p.locator(".today-date")).toContainText("28 de marzo");
  await p.clock.setFixedTime(new Date("2026-03-28T23:05:00Z"));
  await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(p.locator(".today-date")).toContainText("29 de marzo");
  await click(p, "Calendario");
  const selected = p.locator("main input[type=date]").first();
  await selected.fill("2026-03-12");
  await p.clock.setFixedTime(new Date("2026-03-30T00:05:00Z"));
  await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(selected).toHaveValue("2026-03-12");
});
test("Un objetivo lejano conserva el acceso a la agenda", async ({
  page: p,
}) => {
  const s = agenda();
  s.goals[0].due = add(today(), 4000);
  await p.goto("./");
  await restore(p, s);
  await click(p, "Actualizar plan");
  await expect(p.locator("dialog")).toContainText("diez años");
  await click(p, "Cerrar");
  await expect(p.locator(".today")).toBeVisible();
});
test("El avance parcial no desborda al día siguiente y rechaza el cero", async ({
  page: p,
}) => {
  const s = agenda();
  s.slots = [
    {
      id: "bloque",
      g: s.goals[0].id,
      date: today(),
      q: 2,
      m: 60,
      h: 1380,
      lock: true,
    },
  ];
  await p.goto("./");
  await restore(p, s);
  await click(p, "Iniciar estudio");
  await p.locator(".study-picker select").selectOption({ index: 1 });
  await click(p, "Cronómetro");
  await click(p, "Terminar");
  await p.locator("input[name=m]").fill("55");
  await p.locator("input[name=q]").fill("0");
  await click(p, "Guardar sesión");
  await expect(p.locator("input[name=q]")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await p.locator("input[name=q]").fill("1");
  await click(p, "Guardar sesión");
  await expect(p.locator("dialog")).toHaveCount(0);
  await click(p, "Configuración");
  const waiting = p.waitForEvent("download");
  await click(p, "Exportar copia JSON");
  const file = await waiting;
  const data = JSON.parse(
    await (
      await import("node:fs/promises")
    ).readFile(await file.path(), "utf8"),
  );
  expect(data.slots).toEqual([]);
  expect(data.log[0]).toMatchObject({ q: 1, m: 55 });
});
test("El escalador y el nivel quedan visibles con un nombre largo", async ({
  page: p,
}) => {
  await p.goto("./");
  for (const xp of [3850, 6000]) {
    const s = agenda();
    s.goals[0].total = 100;
    s.explorer = {
      name: "Exploradora de abril",
      skin: 1,
      hair: 0,
      style: 0,
      hat: "beanie",
      jacket: "gold",
      bag: "leather",
      pet: "none",
      owned: [],
    };
    for (let i = 0; i < Math.ceil(xp / 130); i++)
      s.log.push({
        id: "row" + i,
        g: s.goals[0].id,
        q: 1,
        m: Math.min(120, xp - 130 * i - 10),
        date: add(today(), -i),
      });
    await restore(p, s);
    for (const width of [621, 801, 1024, 1366]) {
      await p.setViewportSize({ width, height: width === 801 ? 640 : 720 });
      await p.evaluate(() => document.fonts.ready);
      const overlaps = await p.evaluate(() => {
        const box = (s) => document.querySelector(s).getBoundingClientRect();
        const overlaps = (a, b) =>
          a.left < b.right &&
          b.left < a.right &&
          a.top < b.bottom &&
          b.top < a.bottom;
        return (
          overlaps(box(".player"), box(".purse")) ||
          [".player", ".purse", ".forecast", ".place"].some((s) =>
            overlaps(box(".walker"), box(s)),
          )
        );
      });
      expect(overlaps, xp + " XP a " + width).toBe(false);
    }
  }
});

test("El lector aísla un archivo ilegible y una copia dañada no sustituye la agenda", async ({
  page: p,
}) => {
  const s = agenda();
  s.courses = [{ id: "course", area: s.areas[0].id, name: "Prueba" }];
  s.materials = [
    {
      id: "pdf",
      course: "course",
      category: "Apuntes",
      name: "Ejemplo",
      data: btoa("Documento ilegible"),
      filename: "ejemplo.pdf",
    },
  ];
  await p.goto("./");
  await restore(p, s);
  await click(p, "Biblioteca");
  await click(p, "Leer PDF");
  await expect(p.getByText(/No se pudo leer el PDF/)).toBeVisible({
    timeout: 15000,
  });
  await click(p, "Cerrar lector");
  await click(p, "Configuración");
  s.materials[0].data = "!";
  await p
    .locator("input[type=file]")
    .setInputFiles({
      name: "roto.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(s)),
    });
  await expect(p.getByText(/Adjunto dañado/)).toBeVisible();
  await p.reload();
  await click(p, "Biblioteca");
  await expect(p.getByRole("button", { name: "Leer PDF" })).toBeVisible();
});
test("Una sesión rápida respeta el cronómetro ya pausado de ese bloque", async ({
  page: p,
}) => {
  const s = agenda();
  s.slots = [
    {
      id: "tarea",
      g: s.goals[0].id,
      date: today(),
      q: 2,
      m: 60,
      h: 660,
      lock: true,
    },
  ];
  await p.goto("./");
  await restore(p, s);
  await click(p, "Empezar");
  await click(p, "Pomodoro");
  await click(p, "Pausar");
  await click(p, "Cerrar");
  await click(p, "Iniciar estudio");
  await p.locator(".study-picker select").selectOption({ index: 1 });
  await click(p, "Cronómetro");
  await click(p, "Terminar");
  await p.locator("input[name=m]").fill("5");
  await p.locator("input[name=q]").fill("1");
  await click(p, "Guardar sesión");
  await expect(
    p.getByText(/Esta tarea tiene un cronómetro pausado/),
  ).toBeVisible();
  await click(p, "Cerrar");
  await expect(
    p.getByRole("button", { name: "Retomar", exact: true }).first(),
  ).toBeVisible();
});
