import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  blank,
  add,
  sum,
  validate,
  done,
} from "../src/domain/model.ts";
import { simulate } from "../src/domain/planner.ts";
import {
  starter,
  locationAt,
  equip,
  wallet,
} from "../src/expedition/expedition.ts";
test("la expedición conserva el historial y cobra una sola vez por pieza", () => {
  const s = setup();
  s.log.push({ id: "walk", g: s.goals[0].id, q: 1, date, m: 25 });
  const t = trail(s, date);
  assert.equal(t.coins, 15);
  assert.equal(locationAt(t.xp).altitude, 35);
  assert.deepEqual(locationAt(-0.02), locationAt(0));
  assert.equal(locationAt(100).index, 1);
  assert.equal(locationAt(600).route, 1);
  assert.equal(locationAt(600).altitude, 600);
  assert.throws(() => equip(starter, "fox", t));
  assert.throws(() => equip(starter, "crown", { coins: 100, level: 2 }));
  const h = equip(starter, "mint", t);
  assert.equal(wallet(h, t), 5);
  assert.deepEqual(equip(h, "mint", t), h);
  assert.deepEqual(trail({ ...s, explorer: h }, date), t);
  assert.deepEqual(starter.owned, []);
});
import { direction, pack, unpack } from "../src/data/transfer.ts";
test("la sincronización excluye binarios, verifica Drive y conserva identificadores", async () => {
  const s = setup();
  s.explorer = starter;
  s.courses.push({ id: "curso", name: "Cálculo", area: s.areas[0].id });
  s.materials.push({
    id: "pdf",
    course: "curso",
    name: "Tema 1",
    category: "Temario",
    filename: "ejemplo.pdf",
    data: btoa("contenido de prueba"),
  });
  Object.assign(s.goals[0], {
    file: btoa("adjunto antiguo"),
    filename: "base.txt",
  });
  const attachments = new Map();
  let writes = 0;
  const drive = {
    put: async (f) => {
      writes++;
      attachments.set(f.key, f.data);
      return f.key;
    },
    get: async (k) => attachments.get(k),
  };
  const { payload, links } = await pack(s, {}, drive);
  assert.ok(
    !payload.includes(s.materials[0].data) &&
      !payload.includes(s.goals[0].file),
  );
  await pack(s, links, drive);
  assert.equal(writes, 2);
  assert.deepEqual(
    (await unpack(payload, initial(), drive)).state,
    validate(s),
  );
  attachments.set("m-pdf", btoa("otro"));
  await assert.rejects(unpack(payload, initial(), drive));
  assert.deepEqual((await unpack(payload, s, drive)).state, validate(s));
  await assert.rejects(
    pack(
      { ...s, goals: [{ ...s.goals[0], notes: "x".repeat(960000) }] },
      links,
      drive,
    ),
  );
});
test("versiones locales y remotas, conflicto y recuperación", () => {
  const m = { base: 3, ack: 2 };
  assert.equal(direction(m, 2, 3), "equal");
  assert.equal(direction(m, 3, 3), "send");
  assert.equal(direction(m, 2, 4), "receive");
  assert.equal(direction(m, 3, 4), "conflict");
  assert.throws(() => direction(m, 2, 1));
});
import { library } from "../src/sync/drive.ts";
test("Drive solo solicita acceso con permiso, crea carpetas y controla errores", async (t) => {
  let token = "";
  const drive = library(() => token);
  const names = [];
  const item = {
    key: "m-1",
    path: ["Universidad", "Cálculo", "Temario"],
    name: "ejemplo.pdf",
    data: btoa("PDF"),
  };
  const digest = "a".repeat(64);
  const request = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.headers.get("Authorization"), "Bearer prueba");
    if (url.endsWith("?alt=media")) return new Response("PDF");
    if (url.includes("uploadType=resumable"))
      return new Response(null, {
        headers: { Location: "https://www.googleapis.com/upload/test" },
      });
    if (options.method === "PUT")
      return Response.json({ id: "pdf", sha256Checksum: digest });
    if (options.method === "POST") {
      names.push(JSON.parse(options.body).name);
      return Response.json({ id: "folder" + names.length });
    }
    return Response.json({ files: [] });
  });
  await assert.rejects(drive.put(item, digest), /Conecta/);
  assert.equal(request.mock.callCount(), 0);
  token = "prueba";
  assert.equal(await drive.put(item, digest), "pdf");
  assert.deepEqual(names, ["Cumbre", ...item.path]);
  assert.equal(await drive.get("pdf"), item.data);
  await drive.backup("{}");
  assert.equal(names.at(-1), "Copias de seguridad");
  request.mock.mockImplementation(
    async () => new Response(null, { status: 401 }),
  );
  await assert.rejects(drive.get("pdf"), /caducado/);
  request.mock.mockImplementation(
    async () => new Response(null, { status: 403 }),
  );
  await assert.rejects(drive.get("pdf"), /cuota/);
});
import {
  changes,
  folderDifferences,
  destination,
  relocate,
} from "../src/library/libraryModel.ts";
import { priorPaths } from "../src/data/transfer.ts";
test("Biblioteca conserva vínculos al reclasificar y evita mover duplicados", async () => {
  const s = setup();
  const a = s.areas[0].id;
  s.courses = [
    { id: "A", area: a, name: "Cálculo" },
    { id: "B", area: a, name: "Álgebra" },
  ];
  const m = {
    id: "doc",
    course: "A",
    category: "Apuntes",
    name: "Ejemplo",
    filename: "ejemplo.txt",
    data: btoa("contenido"),
  };
  s.materials = [m];
  s.goals[0].courseId = "A";
  s.goals[0].materialId = m.id;
  s.exams = [
    {
      id: "parcial",
      course: "A",
      date,
      name: "Parcial",
      place: "",
      time: "",
      materials: [m.id],
    },
  ];
  s.log = [{ id: "p", g: s.goals[0].id, q: 3, m: 5, date }];
  const same = validate(relocate(s, m, "A", "Otro"));
  assert.deepEqual(same.exams, s.exams);
  const moved = validate(relocate(s, m, "B", "Temario"));
  assert.deepEqual(moved.log, s.log);
  assert.deepEqual(moved.exams[0].materials, []);
  assert.equal(moved.goals[0].materialId, undefined);
  assert.equal(moved.materials[0].id, m.id);
  assert.throws(() =>
    relocate(
      { ...s, materials: [m, { ...m, course: "B", id: "d" }] },
      m,
      "B",
      "Temario",
    ),
  );
  const old = await pack(s, {}, { put: async () => "file" });
  const refs = priorPaths(old.payload, {
    "m-doc": { id: "file", digest: old.links["m-doc"].digest },
  });
  assert.equal(refs["m-doc"].path[1], "Cálculo");
  const updates = [];
  const renamed = {
    ...s,
    courses: [{ ...s.courses[0], name: "Cálculo II" }, s.courses[1]],
  };
  const fresh = await pack(renamed, refs, {
    arrange: async (item, old) => {
      updates.push(item);
      return old.id;
    },
  });
  assert.equal(fresh.links["m-doc"].id, "file");
  assert.equal(updates[0].path[1], "Cálculo II");
  const r = {
    id: "file",
    path: refs["m-doc"].path,
    name: m.filename,
    sha256Checksum: refs["m-doc"].digest,
  };
  const inv = {
    entries: [r],
    folders: [
      { id: "c", name: "Cálculo II", appProperties: { cumbreFolder: "c-A" } },
    ],
  };
  assert.equal(folderDifferences(s, inv).length, 1);
  assert.equal(destination(s, r).id, "A");
  assert.equal(changes(s, inv, refs).length, 0);
  inv.entries.push({ ...r, id: "nuevo" });
  assert.equal(changes(s, inv, refs).length, 1);
  r.sha256Checksum = "b".repeat(64);
  assert.equal(changes(s, inv, refs)[0].changed, true);
});
test("Drive pagina la carpeta, excluye contenido ajeno, exporta y mueve sin borrar", async (t) => {
  const digest = "a".repeat(64);
  const tree = [
    { id: "cumbre", name: "Cumbre", parents: ["root"] },
    { id: "area", name: "Universidad", parents: ["cumbre"] },
    {
      id: "curso",
      name: "Física",
      parents: ["area"],
      appProperties: { cumbreFolder: "c-A" },
    },
    { id: "apuntes", name: "Apuntes", parents: ["curso"] },
    { id: "temario", name: "Temario", parents: ["curso"] },
    {
      id: "pdf",
      name: "Ejemplo.pdf",
      parents: ["apuntes"],
      sha256Checksum: digest,
      appProperties: { cumbre: digest },
      ownedByMe: true,
    },
    { id: "outside", name: "Fuera", parents: ["root"] },
  ];
  for (const row of tree)
    row.mimeType =
      row.id === "pdf"
        ? "application/pdf"
        : "application/vnd.google-apps.folder";
  const writes = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const u = new URL(url),
      q = u.searchParams.get("q"),
      id = u.pathname.split("/").at(-1);
    assert.equal(options.headers.get("Authorization"), "Bearer test");
    if (options.method === "PATCH") {
      writes.push(u);
      return Response.json({});
    }
    if (id === "about")
      return Response.json({ storageQuota: { usage: "33", limit: "100" } });
    if (q === "trashed = false")
      return u.searchParams.has("pageToken")
        ? Response.json({ files: tree.slice(3) })
        : Response.json({ files: tree.slice(0, 3), nextPageToken: "sig" });
    if (q)
      return Response.json({
        files: tree.filter(
          (x) =>
            q.includes("'" + x.name + "'") ||
            q.includes("'" + x.appProperties?.cumbreFolder + "'"),
        ),
      });
    if (id === "native")
      return Response.json({
        name: "Notas",
        id,
        mimeType: "application/vnd.google-apps.document",
      });
    if (id === "export") return new Response("contenido");
    return Response.json(tree.find((x) => x.id === id));
  });
  const drive = library(() => "test");
  const entries = (await drive.catalog()).entries;
  assert.equal(entries.length, 1);
  assert.deepEqual(entries[0].path, ["Universidad", "Física", "Apuntes"]);
  assert.equal((await drive.download("native")).name, "Notas.pdf");
  assert.equal((await drive.quota()).usage, "33");
  const current = { id: "pdf", digest, path: entries[0].path };
  assert.equal(
    await drive.arrange(
      { path: ["Universidad", "Física", "Temario"] },
      current,
    ),
    "pdf",
  );
  assert.equal(writes[0].searchParams.get("addParents"), "temario");
  assert.equal(writes[0].searchParams.get("removeParents"), "apuntes");
  assert.equal(
    await drive.folder(
      ["Universidad", "Física II"],
      ["", "c-A"],
      ["Universidad", "Física"],
    ),
    "curso",
  );
  assert.equal(writes.at(-1).pathname.split("/").at(-1), "curso");
});
const date = "2027-03-28";
function setup(total = 240, cap = 300) {
  const s = initial();
  s.week.fill([540, 540 + cap]);
  s.goals.push({ ...blank(s.areas[0].id), name: "A", total, rate: 60 });
  return s;
}
test("240, 230 y 90", () => {
  const s = setup();
  const g = s.goals[0];
  assert.ok(simulate(s, date, 16).slots.every((x) => x.q === 15));
  s.log.push({ id: "a", g: g.id, q: 10, date, m: 10 });
  const plan = simulate(s, date, 15);
  assert.equal(
    sum(plan.slots, (x) => x.q),
    230,
  );
  assert.deepEqual(plan, simulate(s, date, 15));
  g.total = 120;
  s.log[0].q = 30;
  assert.equal(
    sum(simulate(s, date, 5).slots, (x) => x.q),
    90,
  );
  g.total = 20;
  s.log[0].q = 12;
  assert.equal(simulate(s, date, 1).slots[0].q, 8);
  assert.equal(done(s, g.id), 12);
  s.log.push(s.log[0]);
  assert.throws(() => validate(s));
});
test("déficit y dos áreas", () => {
  const s = setup(1200);
  assert.equal(simulate(s, date, 1).missing[0].m, 900);
  s.goals[0].total = 180;
  s.week.fill([540, 780]);
  s.goals.push({ ...s.goals[0], id: "b", area: s.areas[1].id });
  const p = simulate(s, date, 1);
  assert.equal(
    sum(p.slots, (x) => x.m),
    240,
  );
  assert.equal(p.missing[0].m, 120);
  s.slots = p.slots;
  assert.deepEqual(
    simulate(s, date, 1, s.areas[0].id).slots.find((x) => x.g === "b"),
    p.slots.find((x) => x.g === "b"),
  );
});
test("fechas, sin horas, ciclos, plazos", () => {
  assert.equal(add(date, 1), "2027-03-29");
  assert.equal(add("2027-10-31", 1), "2027-11-01");
  const s = setup(20, 0);
  assert.equal(simulate(s, date, 1).slots.length, 0);
  s.exceptions[date] = [480, 600];
  s.goals[0].due = "2027-03-27";
  assert.equal(simulate(s, date, 1).missing.length, 1);
  s.goals[0].dep = s.goals[0].id;
  assert.throws(() => simulate(s, date, 2));
});
test("bloqueos superpuestos", () => {
  const s = setup(600);
  s.slots = [540, 570].map((h) => ({
    id: "k" + h,
    h,
    m: 60,
    q: 60,
    lock: true,
    date,
    g: s.goals[0].id,
  }));
  const p = simulate(s, date, 1);
  assert.equal(p.warnings.length, 1);
  assert.equal(p.proposed[0].m, 210);
});

import { workload, academyRows, remember } from "../src/domain/study.ts";
import { minutes } from "../src/domain/model.ts";
import { capacity } from "../src/domain/planner.ts";
test("el horizonte visual no concentra el mes en 7 días", () => {
  const s = setup(300);
  s.goals[0].due = add(date, 29);
  const p = simulate(s, date, 7);
  assert.equal(p.slots.length, 30);
  assert.equal(p.slots[0].q, 10);
});
test("franjas múltiples, descanso y sustitución completa", () => {
  const s = setup(300, 120);
  s.extra = s.extra.map(() => [
    [780, 840],
    [810, 900],
  ]);
  assert.equal(capacity(s, date), 240);
  const p = simulate(s, date, 1);
  assert.deepEqual(
    p.slots.map((x) => x.h),
    [540, 780],
  );
  s.exceptions[date] = [0, 0];
  assert.equal(capacity(s, date), 0);
  s.special[date] = [[900, 930]];
  assert.equal(capacity(s, date), 30);
});
test("el simulacro sin margen cabe antes del examen y respeta el inicio", () => {
  const s = setup(30);
  const part = {
    ...s.goals[0],
    kind: "Examen",
    start: date,
    due: add(date, 2),
    margin: 0,
  };
  s.goals = workload([part], 0, 0, 1);
  const mock = s.goals.find((g) => g.phase === "Simulacro");
  const plan = simulate(s, date, 2);
  assert.equal(plan.missing.length, 0);
  assert.equal(plan.slots.find((x) => x.g === mock.id)?.date, add(date, 1));
  assert.equal(workload([{ ...part, margin: 4 }], 0, 0, 1)[1].start, date);
});
test("examen con dificultad, margen y estimación", () => {
  const s = setup();
  const parts = [40, 50, 30].map((total, i) => ({
    ...blank(s.areas[0].id),
    name: "Tema " + i,
    kind: "Examen",
    factor: [1, 1.3, 1.7][i],
    margin: 3,
    due: add(date, 20),
    total,
    rate: 10,
  }));
  s.goals = workload(parts, 0, 50, 3);
  assert.equal(
    sum(s.goals, (g) => minutes(g, g.total)),
    1584,
  );
  assert.equal(workload(parts, 2, 50, 3)[3].total, 624);
  const p = simulate(s, date, 7);
  assert.equal(p.missing.length, 0);
  assert.ok(
    p.slots
      .filter((x) => parts.some((g) => g.id === x.g))
      .every((x) => x.date <= add(date, 17)),
  );
});
test("academia, cambio de fecha, repaso y compatibilidad", () => {
  const s = setup(),
    area = s.areas[0].id;
  const rows = academyRows(
    "Tema 1; 40 páginas; 21/12\nSimulacro; ; 08/01",
    area,
    2027,
    s,
  );
  assert.equal(rows[1].g.due, "2028-01-08");
  s.goals = rows.map((r) => r.g);
  const moved = academyRows("Tema 1; 40 páginas; 22/12", area, 2027, s);
  assert.equal(moved[0].g.id, s.goals[0].id);
  assert.equal(remember(s, s.goals[0], "Mal", date).goals.length, 6);
  delete s.extra;
  delete s.goals[0].factor;
  assert.equal(validate(s).extra.length, 7);
});

import { rangeLabel } from "../src/domain/study.ts";
import { today } from "../src/domain/model.ts";
test("rango del PDF tras avance parcial y otra sesión prevista", () => {
  const s = setup(20);
  const g = s.goals[0];
  g.firstPage = 6;
  g.unit = "páginas";
  s.log.push({ id: "avance", g: g.id, date: today(), q: 3, m: 30 });
  const x = { id: "bloque", g: g.id, date: today(), h: 540, q: 4, m: 40 };
  s.slots.push(x);
  assert.equal(rangeLabel(s, x), "páginas 9–12");
  assert.equal(rangeLabel(s, { ...x, h: 600 }), "páginas 13–16");
});
import {
  schedule,
  splitTopics,
  recovery,
  topics,
} from "../src/domain/adapt.ts";
test("interpretación de horarios, descansos y errores", () => {
  const base = initial().week.map((w) => [w]);
  const w = schedule(
    "De lunes a viernes de 17 a 20; sábado 9:30-12 y 16-18; domingo descanso",
    base,
  );
  assert.deepEqual(w[3], [[1020, 1200]]);
  assert.deepEqual(w[5], [
    [570, 720],
    [960, 1080],
  ]);
  assert.deepEqual(w[6], [[0, 0]]);
  assert.throws(() => schedule("lunes 18 a 16", base));
  assert.throws(() => schedule("lunes 9-12 y 11-13", base));
  assert.deepEqual(base[0], [[0, 0]]);
});
test("temas técnicos, orden y minutos manuales", () => {
  const s = initial();
  s.week.fill([540, 720]);
  const c = { id: "c", area: s.areas[0].id, name: "Cálculo" };
  const e = {
    id: "e",
    course: c.id,
    date: add(date, 6),
    materials: [],
    name: "Examen",
    place: "",
    time: "",
  };
  s.courses.push(c);
  s.exams.push(e);
  const list = splitTopics(
    "Introducción\nUnidad 1 Funciones\nUnidad 2 Límites | 20",
  );
  const next = topics(
    s,
    c,
    e,
    undefined,
    list.join("\n"),
    1.25,
    1,
    false,
    true,
    45,
  );
  assert.deepEqual(
    next.goals.map((g) => g.total),
    [75, 20],
  );
  const plan = simulate(next, date, 7);
  assert.equal(plan.missing.length, 0);
  assert.ok(
    plan.proposed
      .filter((x) => x.g === next.goals[1].id)
      .every((x) => x.date > date),
  );
});
test("productividad proporcional y corrección sin duplicar refuerzos", () => {
  const s = setup(100);
  const x = simulate(s, date, 1).proposed[0];
  s.log.push({ id: x.id, g: x.g, q: 40, m: 50, date });
  for (const score of [1, 2, 3, 4, 5]) {
    const next = recovery(recovery(s, x, 2), x, score);
    assert.equal(
      next.goals.filter((g) => !g.cancel).length,
      score === 5 ? 1 : 2,
    );
    assert.equal(
      next.goals.find((g) => g.related && !g.cancel)?.total ?? 0,
      (5 - score) * 10,
    );
    assert.equal(done(next, x.g), 40);
  }
});
test("repaso final reservado y déficit si cae en descanso", () => {
  const s = initial();
  s.week.fill([540, 720]);
  const c = { id: "asig", area: s.areas[0].id, name: "Arte" };
  const e = {
    id: "prueba",
    course: c.id,
    date: add(date, 5),
    materials: [],
    name: "Examen",
    place: "",
    time: "",
  };
  s.courses.push(c);
  s.exams.push(e);
  const next = topics(
    s,
    c,
    e,
    undefined,
    "Unidad 1",
    1,
    1,
    false,
    true,
    45,
    20,
  );
  const review = next.goals.find((g) => g.finalReview);
  assert.equal(
    simulate(next, date, 7).proposed.find((x) => x.g === review.id).date,
    add(date, 4),
  );
  next.exceptions[add(date, 4)] = [0, 0];
  assert.equal(
    simulate(next, date, 7).missing.find((x) => x.g.id === review.id).m,
    20,
  );
});
import { trail, award } from "../src/expedition/trail.ts";
test("la racha respeta el fin de semana y la excepción del lunes", () => {
  const s = setup();
  s.week[5] = s.week[6] = [0, 0];
  const friday = "2027-03-26",
    monday = add(friday, 3);
  s.log = [{ id: "a", g: s.goals[0].id, q: 1, m: 25, date: friday }];
  assert.equal(trail(s, monday).streak, 1);
  assert.equal(trail(s, add(monday, 1)).streak, 0);
  s.exceptions[monday] = [0, 0];
  s.log.push({ ...s.log[0], id: "b", date: add(monday, 1) });
  const t = trail(s, add(monday, 1));
  assert.equal(t.streak, 2);
  assert.equal(t.active, 1);
  assert.equal(t.xp, 70);
  assert.equal(t.best, 2);
  assert.equal(trail(s, add(monday, 4)).best, 2);
});
test("XP limitada por día, sin duplicar fichas ni contar registros futuros", () => {
  const s = setup();
  const l = {
    id: "e",
    g: s.goals[0].id,
    q: 1,
    m: 140,
    date,
    card: {
      question: "A",
      answer: "B",
      next: date,
      history: [
        { date, grade: "Bien" },
        { date, grade: "Bien" },
      ],
    },
  };
  const next = {
    ...s,
    log: [l, { ...l, id: "f", date: add(date, 2), card: undefined }],
  };
  assert.equal(trail(next, date).xp, 135);
  assert.equal(trail(next, date).level, 2);
  assert.match(award(s, next, date), /Nivel 2/);
  assert.equal(award(next, next, date), "");
  assert.equal(award(s, { ...next, hideTrail: true }, date), "");
  assert.equal(
    trail({ ...s, log: [{ ...l, m: 0, q: 0, card: undefined }] }, date).xp,
    0,
  );
  assert.equal(
    trail({ ...s, log: [{ ...l, m: 0, card: undefined }] }, date).xp,
    10,
  );
  assert.equal(trail({ ...s, log: [{ ...l, m: 0, q: 0 }] }, date).xp, 15);
});

test("cada montaña gana altura y los cambios de mapa conservan el desnivel acumulado", () => {
  for (let i = 0; i < 10; i++) {
    const start = locationAt(i * 600);
    assert.equal(start.remaining, 600);
    assert.equal(start.global, i * 10);
    let last = start;
    for (let n = 1; n < 600; n++) {
      const current = locationAt(i * 600 + n);
      assert.ok(current.x > last.x && current.y <= last.y);
      assert.equal(current.index, Math.floor(n / 100));
      last = current;
    }
    assert.ok(start.y - last.y > 60);
    assert.equal(locationAt((i + 1) * 600).altitude, last.altitude + 1);
  }
  assert.equal(locationAt(5700).climbing, false);
  assert.equal(locationAt(5999).done, false);
  assert.equal(locationAt(6000).percent, 100);
  assert.deepEqual(locationAt(6500), locationAt(6000));
  assert.equal(locationAt(5625).climbing, true);
  const s = setup();
  s.log = [0, 1, 7].map((n) => ({
    id: "test" + n,
    g: s.goals[0].id,
    q: 1,
    m: 20,
    date: add("2026-01-05", n),
  }));
  const t = trail(s, "2026-01-12");
  assert.equal(t.earned, 30);
  assert.equal(t.weekXP, 30);
  assert.equal(t.xp, 90);
});

import { validateBackup } from "../src/domain/model.ts";
import { inspect } from "../src/data/imports.ts";
import { calendarExport } from "../src/data/calendar-export.ts";
test("la capacidad no suma medias horas separadas para una unidad de una hora", () => {
  const s = setup(2, 120);
  s.goals[0].rate = 1;
  const tomorrow = add(date, 1);
  s.exceptions[tomorrow] = [540, 570];
  s.special[tomorrow] = [[630, 660]];
  const p = simulate(s, date, 2);
  assert.equal(p.missing.length, 0);
  assert.equal(p.proposed[0].q, 2);
  s.goals[0].due = add(date, 4000);
  s.slots = p.slots;
  const safe = simulate(s, date, 2);
  assert.match(safe.warnings[0], /diez años/);
  assert.deepEqual(safe.slots, p.slots);
});
test("la restauración detecta adjuntos, horarios y cantidades imposibles", () => {
  const s = setup(2);
  const slot = {
    id: "a",
    h: 1380,
    m: 60,
    q: 2,
    date,
    g: s.goals[0].id,
    lock: false,
  };
  s.slots = [slot];
  assert.deepEqual(validateBackup(s, date), validate(s));
  assert.throws(() =>
    validateBackup({ ...s, slots: [{ ...slot, h: 1435 }] }, date),
  );
  assert.throws(() =>
    validateBackup({ ...s, slots: [{ ...slot, q: 3 }] }, date),
  );
  s.goals[0].file = "!";
  assert.throws(() => validateBackup(s, date), /Adjunto/);
});
test("el historial compacto mantiene las diez versiones e identifica referencias rotas", async () => {
  const s = setup(1825);
  s.slots = Array.from({ length: 1825 }, (_, i) => ({
    id: "sesion-" + i,
    g: s.goals[0].id,
    h: 480 + (i % 5) * 60,
    date: add(date, Math.floor(i / 5)),
    m: 60,
    q: 1,
    lock: false,
  }));
  s.history = Array.from({ length: 10 }, (_, i) => [
    { ...s.slots[0], h: 360 + i },
    ...s.slots.slice(1),
  ]);
  const { payload } = await pack(s, {}, {});
  assert.equal(JSON.parse(payload).format, 2);
  assert.ok(new TextEncoder().encode(payload).length < 950000);
  assert.deepEqual((await unpack(payload, initial(), {})).state, validate(s));
  const invalid = JSON.parse(payload);
  invalid.snapshots[0][0] = 999999;
  await assert.rejects(
    unpack(JSON.stringify(invalid), initial(), {}),
    /historial/,
  );
});
test("el importador ICS lee la duración que exporta Cumbre", async () => {
  const readEvent = (duration) =>
    inspect(
      new File(
        [
          [
            "BEGIN:VCALENDAR",
            "BEGIN:VEVENT",
            "UID:abc",
            "DTSTART:20260329T120000",
            duration,
            "SUMMARY:Trabajo",
            "END:VEVENT",
            "END:VCALENDAR",
          ].join("\r\n"),
        ],
        "agenda.ics",
      ),
    );
  assert.equal(
    await readEvent("DURATION:PT30M"),
    await readEvent("DTEND:20260329T123000"),
  );
  await assert.rejects(readEvent("DURATION:PT999M"));
});

test("una sesión ICS exportada conserva hora, duración y referencia", async () => {
  const s = setup(30);
  const row = {
    id: "sesion",
    g: s.goals[0].id,
    h: 720,
    q: 30,
    m: 30,
    date,
    lock: false,
  };
  const result = await inspect(
    new File([calendarExport(s, [], [row])], "sesion.ics"),
  );
  assert.equal(
    result,
    "A,30,minutos,60,," + date + ",12:00,sesion@study-planner",
  );
});

import { skyAt } from "../src/expedition/daylight.ts";
import { csv } from "../src/data/imports.ts";
import { learned } from "../src/domain/planner.ts";
import { parseHttpUrl } from "../src/domain/model.ts";
import { fileType, safeName } from "../src/sync/drive.ts";
test("el redondeo conserva el último minuto sin ocupar el siguiente", () => {
  for (const [cap, rate, total] of [
    [225, 5.6, 21],
    [450, 2.8, 21],
    [450, 9.2, 69],
    [500, 10.2, 85],
    [225, 11.2, 42],
  ]) {
    const s = setup(total, cap);
    s.goals[0].rate = rate;
    const { proposed } = simulate(s, date, 1);
    assert.equal(proposed[0].q, total);
    assert.equal(proposed[0].m, cap);
    assert.equal(proposed[0].h + proposed[0].m, 540 + cap);
  }
  const s = setup(556);
  Object.assign(s.goals[0], { rate: 0.01, factor: 3 });
  assert.equal(simulate(s, date, 1).proposed.length, 0);
  assert.equal(minutes(s.goals[0], 556), 10008000);
});
test("el registro de hoy desbloquea las dependencias mañana", () => {
  const s = setup(1);
  const g = s.goals[0];
  s.goals.push({ ...blank(g.area), name: "B", dep: g.id, total: 1 });
  s.log.push({ id: "registro", g: g.id, q: 1, m: 1, date });
  assert.equal(simulate(s, date, 2).proposed[0].date, add(date, 1));
  s.log = [];
  g.cancel = true;
  assert.match(simulate(s, date, 2).warnings.join(" "), /Primero completa/);
});
test("el ritmo usa los cinco registros por fecha aunque se importen desordenados", () => {
  const s = setup();
  const g = s.goals[0];
  s.log = [1, 2, 3, 4, 5, 0].map((i) => ({
    date: add(date, i),
    q: i + 1,
    m: 60,
    id: "r" + i,
    g: g.id,
  }));
  assert.equal(learned(s, g), 4);
});
test("la luna completa el recorrido antes de amanecer", () => {
  for (const month of [2, 5, 11]) {
    const x = [];
    for (let m = 0; m < 720; m++) {
      const sky = skyAt(new Date(Date.UTC(2027, month, 21, 0, m)));
      if (sky["data-sky"] === "noche") x.push(parseFloat(sky.style["--orb-x"]));
    }
    assert.ok(x.at(-1) > 67.8 && x.at(-1) <= 68);
  }
});
test("franjas distintas, medianoche y rechazo de instrucciones ambiguas", () => {
  const base = initial().week.map((w) => [w]);
  const w = schedule(
    "lunes 9-10 y martes 19-24:00. Miércoles y viernes 10-11",
    base,
  );
  assert.deepEqual(w[0], [[540, 600]]);
  assert.deepEqual(w[1], [[1140, 1440]]);
  assert.deepEqual(w[3], base[3]);
  for (const x of [
    "lunes no descanso",
    "martes tiempo libre",
    "lunes 21-24:01",
  ])
    assert.throws(() => schedule(x, base));
  for (const review of [-1, 0.5, NaN])
    assert.throws(
      () =>
        topics(
          initial(),
          { name: "A" },
          {},
          undefined,
          "Tema",
          1,
          1,
          false,
          false,
          20,
          review,
        ),
      /duración/,
    );
});
test("CSV español, JSON nulo y calendario con texto escapado", async () => {
  const area = initial().areas[0].id;
  const [g] = csv("A;;;2,5;;;;", area);
  assert.equal(g.rate, 2.5);
  assert.equal(g.unit, "temas");
  assert.equal(g.total, 1);
  await assert.rejects(inspect(new File(["null"], "x.json")), /schema/);
  const event =
    "BEGIN:VEVENT\nSUMMARY:A\\, B\\; C\nDTSTART:20270101T120000\nDTEND:20270101T130000\nEND:VEVENT";
  assert.equal(
    csv(await inspect(new File([event], "x.ics")), area)[0].name,
    "A, B; C",
  );
  await assert.rejects(
    inspect(new File([event.replace("130000", "110000")], "x.ics")),
  );
});
test("la agenda se valida antes de contactar con Drive", async () => {
  const s = setup();
  Object.assign(s.goals[0], { filename: "a.txt", file: btoa("contenido") });
  const { payload } = await pack(s, {}, { put: async () => "file" });
  const packet = JSON.parse(payload);
  packet.agenda.goals[0].area = "invalid";
  let calls = 0;
  await assert.rejects(
    unpack(JSON.stringify(packet), initial(), {
      get: async () => {
        calls++;
        return "";
      },
    }),
  );
  assert.equal(calls, 0);
  assert.equal(
    fileType("Ejemplo.DOCX"),
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  );
  assert.equal(safeName("a/b"), "a-b");
  assert.equal(parseHttpUrl("https://usuario@example.org"), false);
  assert.equal(parseHttpUrl("https://example.org"), true);
});
test("artículos iniciales sin coste y repaso real separado de los puntos", () => {
  assert.throws(
    () => equip(starter, "inventado", { coins: 100, level: 10 }),
    /desconocido/,
  );
  const t = { coins: 50, level: 5 };
  const h = equip(starter, "mint", t);
  assert.equal(equip(h, "gold", t).jacket, "gold");
  const s = setup();
  s.log = Array.from({ length: 7 }, (_, i) => ({
    id: "r" + i,
    date,
    m: 1,
    q: 1,
    g: s.goals[0].id,
    card: { history: [{ date, grade: "Bien" }] },
  }));
  assert.equal(trail(s, date).reviews, 7);
  assert.equal(trail(s, date).scoredReviews, 5);
});

import { backupBlob } from "../src/data/transfer.ts";
test("la copia por partes conserva todos los datos y el formato JSON", async () => {
  const s = setup();
  s.goals[0].file = btoa("a".repeat(200000));
  s.goals[0].filename = "test.txt";
  const blob = backupBlob(s);
  assert.equal(blob.type, "application/json");
  assert.deepEqual(
    JSON.parse(await blob.text()),
    JSON.parse(JSON.stringify(s)),
  );
});
test("la validación distingue los datos antiguos de las altas nuevas", () => {
  const s = setup();
  const g = s.goals[0];
  g.file = btoa("antiguo");
  assert.throws(() => validate(s), /Adjunto/);
  assert.equal(validate(s, true).goals[0].file, g.file);
  g.filename = "a.txt";
  g.related = "missing";
  assert.throws(() => validate(s), /relacionado/);
  delete g.related;
  g.rehearsal = 501;
  assert.throws(() => validate(s), /500/);
});

import { riskIndex, undo, backlog } from "../src/domain/study.ts";
test("la carga no cuenta la jornada del examen ni los días de margen", () => {
  const s = setup(30, 90),
    g = s.goals[0];
  Object.assign(g, { due: date, kind: "Examen" });
  assert.equal(riskIndex(s, date)(g), "No llegas");
  g.due = add(date, 1);
  g.margin = 1;
  assert.equal(riskIndex(s, date)(g), "No llegas");
  g.margin = 0;
  assert.equal(riskIndex(s, date)(g), "Vas bien");
  g.start = g.due;
  assert.equal(riskIndex(s, date)(g), "No llegas");
});
test("un bloque generado y luego movido y bloqueado no se duplica al replanificar", () => {
  const s = setup(120, 60);
  const first = simulate(s, date, 2).proposed[1];
  s.slots = [{ ...first, date: add(date, 2), lock: true }];
  const next = simulate(s, add(date, 1), 2);
  assert.equal(next.slots.length, 2);
  assert.equal(next.slots[0].id, first.id);
  validate({ ...s, slots: next.slots });
});
test("academia rechaza duplicados por mayúsculas y trata minutos como tiempo", () => {
  const s = setup(),
    area = s.areas[0].id;
  assert.throws(() =>
    academyRows("Tema A; ; 02/04\ntema a; ; 05/04", area, 2027, s),
  );
  const row = academyRows("Audio; 45 minutos; 02/04", area, 2027, s)[0].g;
  assert.equal(minutes(row, row.total), 45);
  assert.throws(() => academyRows("Audio; 0 páginas; 02/04", area, 2027, s));
});
test("una copia con un bloque ya registrado no puede sustituir la agenda", () => {
  const s = setup(60);
  const row = { g: s.goals[0].id, id: "repetido", m: 10, q: 10, date };
  s.log = [row];
  s.slots = [{ ...row, h: 0, lock: true }];
  assert.throws(() => validateBackup(s, date));
});
test("la sincronización descarta datos binarios incrustados sin referencia", async () => {
  const s = setup();
  const { payload } = await pack(s, {}, {});
  const raw = JSON.parse(payload);
  Object.assign(raw.agenda.goals[0], {
    filename: "ejemplo",
    file: btoa("contenido"),
  });
  await assert.rejects(unpack(JSON.stringify(raw), initial(), {}));
});

import { reduceReviews } from "../src/domain/study.ts";
test("la valoración solo reduce repasos vinculados y dentro del área elegida", () => {
  const s = setup(100);
  const g = s.goals[0];
  s.log = [{ id: "l", g: g.id, date, q: 20, m: 20, rating: "Bien" }];
  const related = { ...g, id: "vinculado", related: g.id, phase: "Repaso" };
  s.goals.push({ ...g, id: "independiente", phase: "Repaso" }, related);
  assert.deepEqual(
    reduceReviews(s, "").goals.map((x) => x.total),
    [100, 100, 50],
  );
  assert.deepEqual(reduceReviews(s, "otra"), s);
});

test("al deshacer, las sesiones pasadas y realizadas no se vuelven a programar", () => {
  const s = setup(100);
  const slot = {
    id: "pasada",
    g: s.goals[0].id,
    h: 540,
    m: 10,
    q: 10,
    date: add(date, -1),
    lock: false,
  };
  s.slots = [slot, { ...slot, id: "cerrada" }];
  s.closed = ["cerrada"];
  s.log = [{ id: "hecha", g: slot.g, date, q: 10, m: 10 }];
  s.history = [
    ["pasada", "hecha", "pendiente"].map((id) => ({ ...slot, id, date })),
  ];
  const next = undo(s, date);
  assert.deepEqual(
    next.slots.map((x) => x.id),
    ["pasada", "cerrada", "pendiente"],
  );
  assert.deepEqual(backlog(next, date), [slot]);
  assert.equal(next.history.length, 0);
  assert.equal(s.history.length, 1);
  validateBackup(next, date);
});

test("se puede restaurar una copia tras reducir un repaso con sesiones antiguas", () => {
  const s = setup(100);
  const g = s.goals[0];
  g.phase = "Repaso";
  s.log = [{ id: "hecha", g: g.id, date, q: 20, m: 20, rating: "Bien" }];
  const old = {
    id: "anterior",
    g: g.id,
    h: 540,
    m: 80,
    q: 80,
    date: add(date, -1),
    lock: false,
  };
  s.slots = [old];
  const reduced = reduceReviews(s, "");
  assert.equal(reduced.goals[0].total, 60);
  assert.deepEqual(validateBackup(reduced, date).slots, [old]);
  assert.throws(() =>
    validateBackup({ ...reduced, slots: [{ ...old, date }] }, date),
  );
});
