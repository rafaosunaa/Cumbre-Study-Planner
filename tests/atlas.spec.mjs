import { test, expect } from "@playwright/test";
import { initial, blank } from "../src/domain/model.ts";

test("Recorrido por mapas bloqueados, gesto y vuelta sin cambiar los XP", async ({
  page,
}) => {
  await page.goto("./");
  const atlas = page.locator(".atlas");
  const next = atlas.getByRole("button", { name: "Mapa siguiente" });
  const previous = atlas.getByRole("button", { name: "Mapa anterior" });
  const current = atlas.locator(".place");
  await expect(current).toContainText("Pradera del Alba");
  const player = await atlas.locator(".player").innerText();
  await expect(previous).toBeDisabled();
  await next.click();
  await expect(atlas.locator(".map-note")).toContainText("Bosque de Ámbar");
  await expect(atlas.locator(".map-note")).toContainText(
    "Bloqueado · Faltan 600 XP",
  );
  await expect(atlas.locator(".walker")).toHaveCount(0);
  await next.press("ArrowRight");
  await expect(atlas.locator(".mountain-2")).toBeVisible();
  await expect(atlas.locator(".map-note")).toContainText("Valle de los Ríos");
  for (let i = 3; i < 10; i++) await next.press("ArrowRight");
  await expect(atlas.locator(".map-note")).toContainText("La Gran Ascensión");
  await expect(next).toBeDisabled();
  await next.press("Escape");
  await expect(current).toContainText("Campamento base");
  await page.setViewportSize({ width: 320, height: 680 });
  const box = await atlas.locator(".terrain").boundingBox();
  await page.mouse.move(box.x + 220, box.y + 55);
  await page.mouse.down();
  await page.mouse.move(box.x + 70, box.y + 60, { steps: 5 });
  await page.mouse.up();
  await expect(atlas.locator(".map-note")).toContainText("Bloqueado");
  await expect(page.locator("dialog")).toHaveCount(0);
  await expect(
    page.getByText("Volver a mi ruta", { exact: true }),
  ).toBeInViewport();
  await atlas.locator(".place").click();
  expect(await atlas.locator(".player").innerText()).toBe(player);
  await expect(atlas.locator(".walker")).toBeVisible();
  await expect(current).toContainText("Pradera del Alba");
});
test("Los mapas superados se pueden revisar sin alterar la ruta actual", async ({
  page,
}) => {
  await importWalk(page, 120);
  const atlas = page.locator(".atlas");
  await expect(atlas.locator(".place")).toContainText("Bosque de Ámbar");
  await expect(atlas.locator(".place")).toContainText("650 m");
  await atlas.locator(".previous").click();
  await expect(atlas.locator(".map-note")).toContainText("Superado");
  await expect(atlas.locator(".map-note")).toContainText("Pradera del Alba");
  await atlas.locator(".next").click();
  await atlas.locator(".next").click();
  await expect(atlas.locator(".map-note")).toContainText("Faltan 550 XP");
  await page.reload();
  await expect(atlas.locator(".place")).toContainText("650 m");
  await expect(atlas.locator(".player")).toContainText("Nivel 7");
});

async function importWalk(page, minutes) {
  const s = initial();
  const g = {
    ...blank(s.areas[0].id),
    name: "Ejemplo de geografía",
    total: 5,
    start: "2025-01-01",
  };
  s.goals.push(g);
  s.log = Array.from({ length: 5 }, (_, i) => ({
    id: "sesion" + i,
    g: g.id,
    q: 1,
    m: minutes,
    date: "2025-01-0" + (i + 1),
  }));
  await page.goto("./");
  await page
    .getByRole("button", { name: "Configuración", exact: true })
    .filter({ visible: true })
    .first()
    .click();
  await page.locator("input[type=file]").setInputFiles({
    name: "ruta.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(s)),
  });
  await page.getByRole("button", { name: "Confirmar", exact: true }).click();
  await page
    .getByRole("button", { name: "Hoy", exact: true })
    .filter({ visible: true })
    .first()
    .click();
}

test("Una sesión cruza los 600 XP y conserva el desbloqueo", async ({
  page,
}) => {
  await importWalk(page, 108);
  const click = (name) =>
    page
      .getByRole("button", { name, exact: true })
      .filter({ visible: true })
      .first()
      .click();
  await expect(page.locator(".purse")).toContainText("590 XP");
  await click("Iniciar estudio");
  await click("Cronómetro");
  await click("Terminar");
  await page.getByLabel("Minutos reales").fill("25");
  await page.locator("[name=task]").fill("Geografía");
  await click("Guardar sesión");
  await expect(page.locator(".atlas .revealed")).toBeVisible();
  await expect(page.locator(".purse")).toContainText(
    "625 XP · Hoy +35 · Semana +35",
  );
  await page.reload();
  await expect(page.locator(".atlas")).toHaveAttribute("data-route", "1");
  await expect(page.locator(".place")).toContainText("Global 10%");
  await click("Mapa");
  const all = page.locator(".summit-list button");
  await expect(all).toHaveCount(10);
  await all.first().click();
  await expect(page.locator(".expedition .mist")).toBeVisible();
  await expect(page.locator(".expedition .walker")).toHaveCount(0);
  await click("Volver a mi ruta");
  await expect(page.locator(".expedition .walker")).toBeVisible();
});

test("Las diez subidas tienen arte panorámico y una cima más alta que la salida", async ({
  page,
}) => {
  await page.goto("./");
  const atlas = page.locator(".atlas");
  const scenes = new Set();
  for (let i = 0; i < 10; i++) {
    const terrain = atlas.locator(".mountain-" + i);
    await expect(terrain).toBeVisible();
    const scene = await terrain.evaluate(async (element) => {
      const image = new Image();
      image.src = getComputedStyle(
        element.querySelector(".backdrop"),
      ).backgroundImage.split('"')[1];
      await image.decode();
      const markers = [...element.querySelectorAll(".trail-line circle")].map(
        (node) => node.cy.baseVal.value,
      );
      return {
        url: image.src,
        width: image.naturalWidth,
        height: image.naturalHeight,
        markers,
      };
    });
    scenes.add(scene.url);
    expect(scene.width).toBeGreaterThanOrEqual(2000);
    expect(scene.height).toBeGreaterThanOrEqual(640);
    expect(scene.markers).toHaveLength(7);
    expect(scene.markers[0] - scene.markers.at(-1)).toBeGreaterThan(192);
    if (i < 9) await atlas.locator(".next").click();
  }
  expect(scenes.size).toBe(10);
});

test("Los hitos siguen el avance y las vistas previas no cambian de destino", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await importWalk(page, 15);
  const atlas = page.locator(".atlas");
  await expect(atlas.locator(".beacon.reached")).toHaveCount(1);
  await expect(atlas.locator(".beacon.upcoming-stop")).toHaveCount(1);
  await expect(atlas.locator(".forecast")).toContainText("Primer cercado");
  await expect(atlas.locator(".forecast")).toContainText("Faltan 75 XP");
  await atlas.locator(".next").click();
  await expect(atlas.locator(".beacon.upcoming-stop")).toHaveCount(0);
  await atlas.locator(".previous").click();
  await expect(atlas.locator(".forecast")).toContainText("Faltan 75 XP");
  await expect(atlas.locator(".walker")).toBeVisible();
  expect(
    await atlas
      .locator(".terrain")
      .evaluate((el) => el.getAnimations({ subtree: true }).length),
  ).toBe(0);
});

test("Al cambiar de montaña espera la imagen y descarta las peticiones antiguas", async ({
  page,
}) => {
  let release;
  const wait = new Promise((resolve) => {
    release = resolve;
  });
  await page.route("**/ascent-1.webp", async (route) => {
    await wait;
    await route.continue();
  });
  try {
    await page.goto("./");
    const atlas = page.locator(".atlas");
    await atlas.locator(".next").click();
    await expect(atlas.locator(".waiting .old-pass")).toBeVisible();
    await atlas.locator(".next").click();
    await expect(atlas.locator(".mountain-2:not(.waiting)")).toBeVisible();

    release();
    await page.evaluate(async () => {
      const img = new Image();
      img.src = "./ascent-1.webp";
      await img.decode();
    });
    await expect(
      atlas.locator(".mountain-2:not(.waiting) .backdrop"),
    ).toHaveCSS("background-image", /ascent-2/);
  } finally {
    release();
  }
});
