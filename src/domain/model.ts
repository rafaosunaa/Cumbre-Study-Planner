import { z } from "zod";
export const id = () => crypto.randomUUID();
export const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });
export const add = (date: string, n: number) =>
  new Date(Date.parse(date) + 86400000 * n).toISOString().slice(0, 10);
export const weekday = (date: string) => (new Date(date).getUTCDay() + 6) % 7;
const key = z
  .string()
  .regex(/^[a-zA-Z0-9-]+$/)
  .refine((k) => !Object.hasOwn(Object.prototype, k));
const date = z.iso.date();
const num = z.number().int().min(0).max(10000000);
const positive = num.min(1);
const title = z.string().trim().min(1);
const area = z.object({
  id: key,
  name: title,
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  status: z.enum(["Activa", "Pausada", "Archivada", "Papelera"]),
  hidden: z.boolean(),
  icon: z.string(),
  priority: num,
});
const course = z.object({ id: key, area: key, name: title });
const exam = z.object({
  id: key,
  course: key,
  name: title,
  date,
  time: z
    .string()
    .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
    .or(z.literal("")),
  place: z.string(),
  materials: z.array(key),
});
export function parseHttpUrl(value: string) {
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    const u = new URL(value);
    return !u.username && !u.password;
  } catch {
    return false;
  }
}
const material = z
  .object({
    id: key,
    course: key,
    name: title,
    category: z.enum([
      "Temario",
      "Apuntes",
      "Ejercicios",
      "Exámenes anteriores",
      "Otro",
    ]),
    filename: z.string().optional(),
    pages: positive.optional(),
    data: z.string().optional(),
    url: z.string().optional(),
    text: z.string().optional(),
  })
  .refine(
    (m) =>
      m.url
        ? parseHttpUrl(m.url)
        : !!((m.data && m.filename) || m.text?.trim()),
    "Revisa el enlace o el archivo.",
  );
export type Course = z.infer<typeof course>;
export type Exam = z.infer<typeof exam>;
export type Material = z.infer<typeof material>;
export const goal = z.object({
  id: key,
  area: key,
  name: title,
  group: z.string(),
  unit: title,
  total: positive,
  rate: z.number().min(0.01).max(6000),
  priority: num,
  start: date.or(z.literal("")),
  due: date.or(z.literal("")),
  provisional: z.boolean(),
  fixed: date.or(z.literal("")),
  hour: num.max(1439),
  dep: key.or(z.literal("")),
  notes: z.string(),
  url: z.string().refine((s) => !s || parseHttpUrl(s)),
  file: z.string().optional(),
  filename: z.string().optional(),
  external: z.string().optional(),
  cancel: z.boolean(),
  unknown: num.default(0),
  rehearsal: num.default(50),
  mock: z.number().min(0).max(1000).default(3),
  bundle: key.optional(),
  courseId: key.optional(),
  examId: key.optional(),
  materialId: key.optional(),
  firstPage: positive.optional(),
  finalReview: z.boolean().optional(),
  kind: z.enum(["Examen", "Actividad", "Otro"]).default("Otro"),
  subject: z.string().default(""),
  factor: z.number().min(1).max(3).default(1),
  margin: num.max(365).default(0),
  phase: z
    .enum(["Estudio", "Repaso", "Simulacro", "Estimación", "Recuerdo"])
    .default("Estudio"),
  academy: z.boolean().default(false),
  auto: z.boolean().default(false),
  related: key.optional(),
});
const slot = z.object({
  id: key,
  g: key,
  date,
  q: positive,
  m: positive,
  h: num.max(1439),
  lock: z.boolean(),
});
const progress = z.object({
  id: key,
  g: key,
  date,
  q: num,
  m: num,
  rating: z.string().optional(),
  productivity: z.number().int().min(1).max(5).optional(),
  note: z.string().optional(),
  card: z
    .object({
      question: title,
      answer: title,
      next: date,
      history: z.array(
        z.object({ date, grade: z.enum(["Otra vez", "Difícil", "Bien"]) }),
      ),
    })
    .optional(),
});
const windowSchema = z
  .tuple([num.max(1439), num.max(1440)])
  .refine(([a, b]) => a <= b);
const explorer = z
  .object({
    name: z.string().trim().min(1).max(20),
    skin: num.max(4),
    hair: num.max(4),
    style: num.max(2),
    hat: z.enum(["beanie", "bare", "green", "sun", "crown"]),
    jacket: z.enum(["gold", "red", "blue", "violet", "mint"]),
    bag: z.enum(["leather", "forest", "glacier", "night"]),
    pet: z.enum(["none", "bird", "fox", "cat"]),
    owned: z
      .array(
        z.enum([
          "sun",
          "crown",
          "violet",
          "mint",
          "glacier",
          "night",
          "fox",
          "cat",
        ]),
      )
      .max(8),
  })
  .refine(
    (h) =>
      new Set(h.owned).size === h.owned.length &&
      [h.hat, h.jacket, h.bag, h.pet].every((v) =>
        [
          "beanie",
          "bare",
          "green",
          "gold",
          "red",
          "blue",
          "leather",
          "forest",
          "none",
          "bird",
          ...h.owned,
        ].includes(v),
      ),
  );
export type Explorer = z.infer<typeof explorer>;
const schema = z.object({
  explorer: explorer.optional(),
  schema: z.literal(1),
  rev: num,
  areas: z.array(area),
  courses: z.array(course).default([]),
  exams: z.array(exam).default([]),
  materials: z.array(material).default([]),
  goals: z.array(goal),
  slots: z.array(slot),
  log: z.array(progress),
  week: z.array(windowSchema).length(7),
  exceptions: z.record(date, windowSchema),
  reserve: num.max(1440),
  history: z.array(z.array(slot)),
  batch: z.array(key),
  dark: z.boolean(),
  theme: z.enum(["Sistema", "Claro", "Oscuro"]).optional(),
  hideTrail: z.boolean().optional(),
  target: num.min(1).max(7).default(5),
  extra: z
    .array(z.array(windowSchema))
    .length(7)
    .default(() => Array.from({ length: 7 }, () => [])),
  special: z.record(date, z.array(windowSchema)).default({}),
  closed: z.array(key).default([]),
});
export type State = z.infer<typeof schema>;
export type Goal = z.infer<typeof goal>;
export type Area = z.infer<typeof area>;
export type Slot = z.infer<typeof slot>;
export const blankArea = (name: string, color = "#1762ea"): Area => ({
  id: id(),
  name,
  color,
  status: "Activa",
  hidden: false,
  icon: "",
  priority: 2,
});
export const initial = (): State => ({
  schema: 1,
  rev: 0,
  areas: [blankArea("Universidad"), blankArea("Oposiciones", "#8553d6")],
  goals: [],
  courses: [],
  exams: [],
  materials: [],
  slots: [],
  log: [],
  week: Array.from({ length: 7 }, () => [0, 0]),
  exceptions: {},
  reserve: 0,
  history: [],
  batch: [],
  dark: false,
  theme: "Sistema",
  target: 5,
  extra: Array.from({ length: 7 }, () => []),
  special: {},
  closed: [],
});
export const blank = (area: string): Goal => ({
  id: id(),
  area,
  name: "",
  group: "",
  unit: "páginas",
  total: 1,
  rate: 12,
  priority: 2,
  start: "",
  due: "",
  provisional: false,
  fixed: "",
  hour: 540,
  dep: "",
  notes: "",
  url: "",
  cancel: false,
  unknown: 0,
  rehearsal: 50,
  mock: 3,
  kind: "Otro",
  subject: "",
  factor: 1,
  margin: 0,
  phase: "Estudio",
  academy: false,
  auto: false,
});
export const sum = <T>(a: T[], fn: (v: T) => number) =>
  a.reduce((s, v) => s + fn(v), 0);
export const done = (s: State, g: string) =>
  sum(
    s.log.filter((l) => l.g === g),
    (l) => l.q,
  );
// Snap only floating point noise near an integer. Long estimates are not single slots.
export function nearInteger(value: number) {
  const rounded = Math.round(value);
  return Math.abs(value - rounded) <= 4 * Number.EPSILON * Math.abs(value)
    ? rounded
    : value;
}
export const minutes = (g: Goal, q: number) =>
  Math.ceil(nearInteger((q * 60 * g.factor) / g.rate));
export function progressByGoal(s: State) {
  const counts = new Map<string, number>();
  for (const x of s.log) counts.set(x.g, (counts.get(x.g) ?? 0) + x.q);
  return counts;
}
export function validate(data: unknown, legacy = false) {
  const s = schema.parse(data);
  for (const rows of [
    s.areas,
    s.courses,
    s.exams,
    s.materials,
    s.goals,
    s.log,
    s.slots,
    ...s.history,
  ])
    if (new Set(rows.map((r) => r.id)).size !== rows.length)
      throw Error("Identificador repetido");
  const areas = new Set(s.areas.map((a) => a.id));
  const courses = new Map(s.courses.map((c) => [c.id, c.area]));
  const materials = new Map(s.materials.map((m) => [m.id, m.course]));
  const exams = new Map(s.exams.map((e) => [e.id, e.course]));
  const goals = new Map(s.goals.map((g) => [g.id, g]));
  const counts = progressByGoal(s);
  const checked = new Set<string>();
  for (const c of s.courses)
    if (!areas.has(c.area)) throw Error("Área de la asignatura inexistente");
  for (const x of [...s.materials, ...s.exams])
    if (!courses.has(x.course)) throw Error("Asignatura inexistente");
  for (const e of s.exams)
    if (e.materials.some((k) => materials.get(k) !== e.course))
      throw Error("Material ajeno al examen");
  for (const g of s.goals) {
    if (
      (g.courseId && courses.get(g.courseId) !== g.area) ||
      (g.examId && (!g.courseId || exams.get(g.examId) !== g.courseId)) ||
      (g.materialId &&
        (!g.courseId || materials.get(g.materialId) !== g.courseId))
    )
      throw Error("Revisa la asignatura del objetivo.");
    if (legacy) {
      if (g.file && !g.filename?.trim()) g.filename = g.name + ".bin";
      if (g.related && (!goals.has(g.related) || g.related === g.id))
        g.related = undefined;
    }
    if (!legacy && g.rehearsal > 500)
      throw Error("El repaso no puede exceder el 500 %.");
    if (g.related && (!goals.has(g.related) || g.related === g.id))
      throw Error("Objetivo relacionado inexistente");
    if (g.file && !g.filename?.trim())
      throw Error("Adjunto sin nombre en " + g.name);
    if (
      !areas.has(g.area) ||
      (counts.get(g.id) ?? 0) > g.total ||
      (g.due && g.start > g.due) ||
      (g.fixed &&
        (g.fixed < g.start ||
          (g.due && g.fixed > g.due) ||
          g.hour + minutes(g, g.total) > 1440))
    )
      throw Error("Revisa área, fechas, duración y progreso de " + g.name);
    const visited = new Set([g.id]);
    let dep = g.dep;
    while (dep && !checked.has(dep)) {
      const p = goals.get(dep);
      if (!p || visited.has(dep))
        throw Error("Dependencia circular o inexistente");
      visited.add(dep);
      dep = p.dep;
    }
    for (const id of visited) checked.add(id);
  }
  for (const row of [...s.log, ...s.slots, ...s.history.flat()])
    if (!goals.has(row.g)) throw Error("Objetivo inexistente");
  if (!legacy)
    for (const slot of [...s.slots, ...s.history.flat()])
      if (slot.h + slot.m > 1440)
        throw Error(
          "Horario o cantidad incompatible en " + goals.get(slot.g)!.name,
        );
  return s;
}
export const clock = (n: number) =>
  String(Math.floor(n / 60)).padStart(2, "0") +
  ":" +
  String(n % 60).padStart(2, "0");
export const parseTime = (s: string) =>
  Number(s.slice(0, 2)) * 60 + Number(s.slice(3));

// Stricter checks on incoming backups must not prevent opening a legacy local agenda.
export function validateBackup(input: unknown, day: string) {
  const s = validate(input);
  const goals = new Map(s.goals.map((g) => [g.id, g]));
  const counts = progressByGoal(s);
  const logged = new Set(s.log.map((x) => x.id));
  const remaining = new Map(
    s.goals.map((g) => [g.id, g.total - (counts.get(g.id) ?? 0)]),
  );
  for (const slot of s.slots) {
    if (logged.has(slot.id))
      throw Error("La sesión ya aparece en el historial.");
    const g = goals.get(slot.g)!;
    if (slot.h + slot.m > 1440 || slot.q > g.total)
      throw Error("Horario o cantidad incompatible en " + g.name);
    if (slot.date >= day) {
      const left = remaining.get(slot.g)! - slot.q;
      if (left < 0)
        throw Error(
          "Hay más unidades programadas de las pendientes en " + g.name,
        );
      remaining.set(slot.g, left);
    }
  }
  function check(data: string | undefined, name: string) {
    if (data === undefined) return;
    try {
      if (!data || !atob(data).length) throw Error();
    } catch {
      throw Error("Adjunto dañado en " + name);
    }
  }
  for (const g of s.goals) check(g.file, g.name);
  for (const m of s.materials) check(m.data, m.name);
  return s;
}
