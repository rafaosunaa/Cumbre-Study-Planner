import { test, expect } from "@playwright/test";
import { initial, blank } from "../src/domain/model.ts";
import { readFile } from "node:fs/promises";
async function snapshot(page, seed) {
  return page.evaluate(async (seed) => {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open("study-planner");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const tx = db.transaction("state", seed ? "readwrite" : "readonly");
      const store = tx.objectStore("state");
      if (seed) store.put(seed, "current");
      const record = store.get("current"),
        keys = store.getAllKeys();
      await new Promise((resolve, reject) => {
        tx.oncomplete = resolve;
        tx.onabort = () => reject(tx.error);
      });
      return {
        record: record.result,
        keys: keys.result.filter(Array.isArray),
        writes: window.binaryWrites,
      };
    } finally {
      db.close();
    }
  }, seed);
}
const click = (p, name) =>
  p
    .getByRole("button", { name, exact: true })
    .filter({ visible: true })
    .first()
    .click();
test("Adjuntos antiguos, escritura atómica, sustitución y copia completa", async ({
  page: p,
}) => {
  const s = initial(),
    area = s.areas[0].id;
  s.courses.push({ id: "curso", name: "Ejemplo", area });
  s.materials.push({
    id: "tema",
    name: "Documento",
    category: "Apuntes",
    course: "curso",
    filename: "ejemplo.bin",
    data: btoa("abc\x00\xff"),
  });
  s.goals.push({
    ...blank(area),
    name: "Actividad",
    filename: "meta.txt",
    file: btoa("meta"),
  });
  await p.goto("./");
  await p.locator(".today").waitFor();
  await snapshot(p, s);
  await p.reload();
  await p.locator(".today").waitFor();
  await p.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    window.binaryWrites = 0;
    IDBObjectStore.prototype.put = function (value, key) {
      if (Array.isArray(key)) window.binaryWrites++;
      if (key === "current" && window.failSave)
        throw new DOMException("Sin espacio", "QuotaExceededError");
      return put.apply(this, arguments);
    };
  });
  await p.locator(".theme-switch").click();
  await expect.poll(async () => (await snapshot(p)).record.layout).toBe(2);
  const before = await snapshot(p);
  expect(before.keys).toHaveLength(2);
  expect(before.writes).toBe(2);
  expect(before.record.agenda.materials[0].data).toBeUndefined();
  expect(before.record.agenda.goals[0].file).toBeUndefined();
  await p.locator(".theme-switch").click();
  await expect
    .poll(async () => (await snapshot(p)).record.rev)
    .toBe(before.record.rev + 1);
  expect((await snapshot(p)).writes).toBe(2);
  await click(p, "Configuración");
  const next = structuredClone(s);
  delete next.goals[0].file;
  delete next.goals[0].filename;
  next.materials[0].data = btoa("nuevo");
  async function restore() {
    await p
      .locator("input[type=file]")
      .setInputFiles({
        name: "datos.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(next)),
      });
    await click(p, "Confirmar");
  }
  await p.evaluate(() => (window.failSave = true));
  await restore();
  await expect(p.locator(".feedback")).toContainText("espacio disponible");
  expect((await snapshot(p)).keys).toEqual(before.keys);
  async function backup() {
    await p.reload();
    await click(p, "Configuración");
    const file = p.waitForEvent("download");
    await click(p, "Exportar copia JSON");
    return JSON.parse(await readFile(await (await file).path(), "utf8"));
  }
  const old = await backup();
  expect(old.materials).toEqual(s.materials);
  expect(old.goals[0].file).toBe(s.goals[0].file);
  await restore();
  await expect
    .poll(async () => (await snapshot(p)).keys)
    .toEqual([["binary", "current", "m-tema"]]);
  const updated = await backup();
  expect(updated.materials).toEqual(next.materials);
  expect(updated.goals[0].id).toBe(s.goals[0].id);
  expect(updated.goals[0].file).toBeUndefined();
});
