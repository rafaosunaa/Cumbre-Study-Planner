import { createServer } from "vite";
import { chromium, expect } from "@playwright/test";
if (
  process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8088" ||
  process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099"
)
  throw Error("Solo emuladores");
Object.assign(process.env, {
  VITE_FIREBASE_PROJECT_ID: "demo-cumbre",
  VITE_FIREBASE_API_KEY: "demo-key",
  VITE_FIREBASE_APP_ID: "demo-app",
});
const server = await createServer({
  server: { host: "127.0.0.1", port: 5191, strictPort: true },
});
await server.listen();
const browser = await chromium.launch();
const second = process.env.CUMBRE_SECOND_BROWSER
  ? await chromium.launch({ executablePath: process.env.CUMBRE_SECOND_BROWSER })
  : browser;
const button = (p, name) =>
  p
    .getByRole("button", { name, exact: true })
    .filter({ visible: true })
    .first()
    .click({ timeout: 15000 });
async function character(p, name) {
  await p.locator(".camp-menu button").first().click();
  await p.getByLabel("Nombre del personaje").fill(name);
  await button(p, "Guardar personaje");
  await expect(p.locator(".player b")).toHaveText(name);
}
async function device(first) {
  const context = await (first ? browser : second).newContext();
  const p = await context.newPage();
  p.setDefaultTimeout(60000);
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
  p.on("pageerror", (e) => console.log(e.message));
  await p.goto("http://127.0.0.1:5191/study-planner/", {
    waitUntil: "domcontentloaded",
  });
  await p.locator(".app").waitFor();
  if (first) {
    await button(p, "Seguir como invitado");
    await character(p, "Invitado");
    await button(p, "Iniciar sesión");
  }
  if (first) await p.getByLabel("Mantener la sesión iniciada").check();
  const popup = p.waitForEvent("popup");
  await button(p, "Continuar con Google");
  const g = await popup;
  await g.waitForLoadState();
  if (first) {
    await g.getByText(/add new account/i).click();
    await g.getByText(/auto.generate/i).click();
    await g
      .getByText(/sign in with google/i)
      .last()
      .click();
  } else await g.locator("li").first().click();
  if (first) {
    await expect(p.locator(".guest-choice")).toBeVisible({ timeout: 15000 });
    await expect(p.locator("main header h1")).toHaveText("Hoy");
    await expect(p.locator(".account")).toHaveCount(0);
    await button(p, "Copiar mi agenda de invitado");
    await expect(p.locator("main[inert]")).toHaveCount(1);
    await button(p, "Confirmar");
    await expect(p.locator("footer")).toContainText("Sincronizado", {
      timeout: 20000,
    });
  }
  await expect(p.locator(".player b")).toHaveText(
    first ? "Invitado" : "Sierra",
    { timeout: 20000 },
  );
  await expect(p.locator("main header h1")).toHaveText("Hoy");
  await expect(p.locator(".brand-name small").first()).toHaveText(
    "Study Planner",
  );
  return p;
}
try {
  const a = await device(true);
  await character(a, "Sierra");
  await expect(a.locator("footer")).toContainText("Sincronizado", {
    timeout: 15000,
  });
  const url = a.url();
  const reopened = await a.context().newPage();
  await reopened.goto(url);
  await expect(reopened.locator(".player b")).toHaveText("Sierra", {
    timeout: 20000,
  });
  await expect(reopened.locator(".account-link")).toHaveAttribute("title", /@/);
  await reopened.close();
  const b = await device(false);
  await b.reload();
  await expect(b.locator(".player b")).toHaveText("Sierra", { timeout: 20000 });
  const separate = await b.context().newPage();
  await separate.goto(url);
  await expect(separate.locator(".access-page h1")).toHaveText(
    "Iniciar sesión",
    {
      timeout: 20000,
    },
  );
  await separate.close();
  await button(a, "Biblioteca");
  await button(a, "Nueva asignatura");
  await a.locator("dialog [name=name]").fill("Cálculo");
  await button(a, "Crear asignatura");
  await button(a, "Añadir material");
  await button(a, "Texto");
  await a.locator("dialog [name=name]").fill("Tema compartido");
  await a.locator("dialog textarea").fill("Texto ficticio");
  await button(a, "Guardar material");
  await expect(a.locator("footer")).toContainText("Sincronizado", {
    timeout: 15000,
  });
  await expect(b.locator(".notice")).toContainText("actualizada", {
    timeout: 15000,
  });
  await button(b, "Biblioteca");
  await expect(b.locator(".lib-list")).toContainText("Tema compartido", {
    timeout: 15000,
  });
  await button(b, "Hoy");
  await button(a, "Hoy");
  await character(a, "Sol");
  await expect(b.locator(".player b")).toHaveText("Sol", { timeout: 20000 });
  await b.context().setOffline(true);
  await character(b, "Local");
  await character(a, "Remoto");
  await expect(a.locator("footer")).toContainText("Sincronizado", {
    timeout: 15000,
  });
  await b.context().setOffline(false);
  await button(b, "Configuración");
  await button(b, "Conservar la nube");
  await button(b, "Confirmar");
  await expect(b.locator(".account")).toContainText("Sincronizado", {
    timeout: 15000,
  });
  const recovery = b.waitForEvent("download");
  await button(b, "Descargar copia del último conflicto");
  const stream = await (await recovery).createReadStream();
  let json = "";
  stream.setEncoding("utf8");
  for await (const part of stream) json += part;
  expect(JSON.parse(json).explorer.name).toBe("Local");
  await button(b, "Hoy");
  await expect(b.locator(".player b")).toHaveText("Remoto");
  await a.locator(".account-link").click();
  await button(a, "Cerrar sesión");
  await button(a, "Cancelar");
  await button(a, "Cerrar sesión");
  await button(a, "Confirmar");
  await expect(a.locator(".access-page h1")).toHaveText("Iniciar sesión", {
    timeout: 15000,
  });
  await a.reload();
  await button(a, "Seguir como invitado");
  await expect(a.locator(".player b")).toHaveText("Invitado");
  console.log(
    "OK migración, dos equipos, cambios offline, conflicto, cierre y recuperación del invitado",
  );
} catch (e) {
  for (const p of browser.contexts().flatMap((c) => c.pages()))
    console.log(
      (
        await p
          .locator("body")
          .innerText()
          .catch(() => "")
      ).slice(0, 600),
    );
  throw e;
} finally {
  if (second !== browser) await second.close();
  await browser.close();
  await server.close();
}
