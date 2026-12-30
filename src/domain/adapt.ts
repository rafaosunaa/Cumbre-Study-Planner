import {
  blank,
  done,
  minutes,
  today,
  type State,
  type Slot,
  type Goal,
  type Exam,
  type Course,
  type Material,
} from "./model.ts";
import { normalize } from "./planner.ts";
type Interval = [number, number];
const names = [
  "lunes",
  "martes",
  "miercoles",
  "jueves",
  "viernes",
  "sabado",
  "domingo",
];
const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
export function schedule(text: string, base: Interval[][]) {
  const week = structuredClone(base);
  const clauses = plain(text)
    .replace(
      /(\d(?:\s*h)?|descanso|libre)\s+(?:y\s+)?(?=(?:el\s+|los\s+|de\s+)?(?:lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b)/g,
      "$1;",
    )
    .replace(/\.(?=\s+|$)/g, ";")
    .replace(
      /(lunes|martes|miercoles|jueves|viernes|sabados?|domingos?),\s*(?=lunes|martes|miercoles|jueves|viernes|sabados?|domingos?)/g,
      "$1 y ",
    )
    .split(
      /\n|;|,\s*(?=(?:de\s+)?(?:lunes|martes|miercoles|jueves|viernes|sabado|domingo|fin de semana))/,
    )
    .filter((t) => t.trim());
  if (!clauses.length) throw Error("Indica los días y las horas.");
  for (const row of clauses) {
    const line = row
      .replace(/\b(?:los|de|desde|puedo|estudiar|las)\b/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const days = [
      ...line.matchAll(
        /\b(lunes|martes|miercoles|jueves|viernes|sabados?|domingos?)\b/g,
      ),
    ].map((m) => names.indexOf(m[0].replace(/^(sabado|domingo)s$/, "$1")));
    let selected = days;
    if (/todos (?:los )?dias|cada dia/.test(line))
      selected = [0, 1, 2, 3, 4, 5, 6];
    else if (/fin de semana|fin semana/.test(line)) selected = [5, 6];
    else if (/entre semana|laborables/.test(line)) selected = [0, 1, 2, 3, 4];
    else if (
      days.length === 2 &&
      /\b(?:lunes|martes|miercoles|jueves|viernes|sabados?|domingos?)\s*(?:a|hasta|-)\s*(?:lunes|martes|miercoles|jueves|viernes|sabados?|domingos?)\b/.test(
        line,
      )
    ) {
      selected = Array.from(
        { length: 1 + ((days[1]! - days[0]! + 7) % 7) },
        (_, i) => (days[0]! + i) % 7,
      );
    }
    const ranges: Interval[] = [];
    if (
      /\bno\b(?! estudio\b)/.test(line) ||
      (/\btiempo libre\b/.test(line) && !/\btiempo libre\b.*\d/.test(line))
    )
      throw Error("Indica descanso o un horario explícito.");
    const rest = /\b(?:descanso|descansar|libres?|no estudio)\b/.test(
      line.replace(/tiempo libre/g, ""),
    );
    const extra = line.replace(
      /(\d{1,2})(?:[:.](\d{2}))?\s*h?\s*(?:a|hasta|[-–])\s*(\d{1,2})(?:[:.](\d{2}))?\s*h?\b/g,
      (_, a, b = 0, c, d = 0) => {
        if (+a > 23 || +c > 24 || (+c === 24 && +d !== 0) || +b > 59 || +d > 59)
          throw Error("Hora inválida en " + row);
        ranges.push([+a * 60 + +b, +c * 60 + +d]);
        return " ";
      },
    );
    ranges.sort((a, b) => a[0] - b[0]);
    if (
      !selected.length ||
      /\d|excepto|menos|salvo/.test(extra) ||
      rest === !!ranges.length ||
      ranges.some(([a, b], i) => a >= b || (i > 0 && a < ranges[i - 1]![1]))
    )
      throw Error(
        "Revisa esta línea: " +
          row.trim() +
          ". Usa horas de 24 h y tramos sin solapar.",
      );
    for (const i of selected)
      week[i] = rest ? [[0, 0]] : structuredClone(ranges);
  }
  return week;
}
export const levels = ["Muy baja", "Baja", "Media", "Alta", "Muy alta"];
export function recovery(s: State, x: Slot, score: number) {
  const l = s.log.find((l) => l.id === x.id)!;
  const g = s.goals.find((g) => g.id === x.g)!;
  const key = "review-" + x.id;
  const existing = s.goals.find((g) => g.id === key);
  const effort = score ? Math.ceil((minutes(g, l.q) * (5 - score)) / 4) : 0;
  const amount = Math.max(done(s, key), effort);
  const goals = s.goals.filter((g) => g.id !== key);
  if (amount || existing)
    goals.push({
      ...blank(g.area),
      ...existing,
      id: key,
      name: "Reforzar · " + g.name,
      group: g.group,
      subject: g.subject,
      courseId: g.courseId,
      examId: g.examId,
      materialId: g.materialId,
      related: g.id,
      kind: g.kind,
      phase: "Repaso",
      unit: "minutos",
      rate: 60,
      total: amount || 1,
      cancel: !amount,
      due: g.due,
      start: g.start,
      priority: Math.max(g.priority, 4),
    });
  const next = {
    ...s,
    goals,
    slots: s.slots.filter((t) => amount || t.g !== key),
  };
  return { ...next, slots: normalize(next, today()) };
}
export function splitTopics(text: string) {
  const lines = text
    .split(/\r?\n/)
    .map((x) => x.replace(/^[\s•#*-]+/, "").trim())
    .filter(Boolean);
  const headings = lines.filter((x) =>
    /^(tema|unidad|bloque|cap[ií]tulo|m[oó]dulo|lecci[oó]n)\s+\S+|^\d+[.)]\s+/i.test(
      x,
    ),
  );
  return [
    ...new Set(
      headings.length ? headings : lines.filter((x) => x.length < 140),
    ),
  ];
}
export function topics(
  s: State,
  c: Course,
  e: Exam,
  m: Material | undefined,
  text: string,
  level: number,
  mastery: number,
  technical: boolean,
  ordered: boolean,
  base: number,
  review = 0,
) {
  if (
    !Number.isInteger(review) ||
    review < 0 ||
    review > 1440 ||
    ![base, level, mastery].every((v) => Number.isFinite(v) && v > 0)
  )
    throw Error("Revisa la duración, el nivel y los minutos de repaso.");
  const lines = text
    .split(/\r?\n/)
    .map((t) => t.trim())
    .filter(Boolean);
  if (!lines.length || lines.length > 100)
    throw Error("Introduce entre 1 y 100 temas por tanda.");
  const bundle = crypto.randomUUID();
  const goals: Goal[] = [];
  for (const line of lines) {
    const [name, value, ...extra] = line.split("|").map((v) => v.trim());
    if (
      !name ||
      extra.length ||
      (value !== undefined &&
        (!Number.isInteger(+value) || +value < 1 || +value > 10080))
    )
      throw Error("Revisa el tema y sus minutos: " + line);
    if (
      [...s.goals, ...goals].some(
        (g) => g.examId === e.id && !g.cancel && plain(g.name) === plain(name),
      )
    )
      throw Error("Tema repetido: " + name);
    const difficult =
      technical ||
      /calculo|fisica|algebra|quimica|estadistica|programacion|matematic|ingenier|integrales|derivadas|ecuacion/.test(
        plain(c.name + " " + name),
      );
    const total = value
      ? +value
      : 5 * Math.ceil((base * level * mastery * (difficult ? 1.25 : 1)) / 5);
    if (!Number.isSafeInteger(total) || total < 1 || total > 10000000)
      throw Error("Estimación fuera de rango");
    goals.push({
      ...blank(c.area),
      courseId: c.id,
      examId: e.id,
      materialId: m?.id,
      group: c.name,
      subject: e.name,
      name,
      total,
      unit: "minutos",
      rate: 60,
      bundle,
      kind: "Examen",
      due: e.date,
      margin: review ? 1 : 0,
      dep: ordered ? (goals.at(-1)?.id ?? "") : "",
      notes: value
        ? "Duración manual"
        : (difficult ? "Contenido técnico · " : "") +
          "Estimación por nivel y dominio",
    });
  }
  if (review) {
    if (review > 1440) throw Error("El repaso no puede durar más de un día.");
    if (s.goals.some((g) => g.examId === e.id && g.finalReview && !g.cancel))
      throw Error(
        "Este examen ya tiene repaso final. Deja los minutos a cero.",
      );
    goals.push({
      ...blank(c.area),
      courseId: c.id,
      examId: e.id,
      group: c.name,
      subject: e.name,
      name: "Repaso final · " + e.name,
      unit: "minutos",
      rate: 60,
      total: review,
      bundle,
      kind: "Examen",
      phase: "Repaso",
      due: e.date,
      finalReview: true,
      notes: "Día anterior al examen",
      dep: ordered ? goals.at(-1)!.id : "",
    });
  }
  return { ...s, goals: [...s.goals, ...goals] };
}
