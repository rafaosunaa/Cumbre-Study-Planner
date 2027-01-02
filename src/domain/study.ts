import {
  add,
  blank,
  done,
  progressByGoal,
  id,
  minutes,
  sum,
  today,
  validate,
  type State,
  type Goal,
  type Slot,
} from "./model.ts";
import {
  active,
  deadline,
  ranges,
  learned,
  simulate,
  normalize,
} from "./planner.ts";
export const duration = (m: number) =>
  m < 60
    ? m + " min"
    : Math.floor(m / 60) + " h" + (m % 60 ? " " + (m % 60) + " min" : "");
export const distance = (date: string, from = today()) =>
  Math.round((Date.parse(date) - Date.parse(from)) / 86400000);
export const color = (g: Goal) =>
  "hsl(" +
  [212, 262, 320, 191, 235, 290, 201, 275, 309][
    Array.from(g.courseId || g.subject || g.group || g.name).reduce(
      (a, c) => (a * 31 + c.charCodeAt(0)) >>> 0,
      0,
    ) % 9
  ] +
  " 66% 52%)";
export function workload(
  parts: Goal[],
  unknown: number,
  review: number,
  mock: number,
  old: Goal[] = [],
) {
  if (!parts[0]) throw Error("Añade al menos una parte.");
  const base = parts[0],
    study = sum(parts, (g) => minutes(g, g.total));
  const rows = [...parts];
  function extra(phase: Goal["phase"], total: number, start: string) {
    const prev = old.find((g) => g.phase === phase);
    if (total > 0 || prev)
      rows.push({
        ...base,
        id: prev?.id ?? id(),
        name: phase,
        phase,
        unit: "minutos",
        rate: 60,
        auto: false,
        factor: 1,
        total: Math.max(total, 1),
        start,
        cancel: !total,
      });
  }
  const estimate = Math.ceil((study * unknown) / parts.length);
  extra("Estimación", estimate, base.start);
  if (base.kind === "Examen") {
    extra("Repaso", Math.ceil(((study + estimate) * review) / 100), base.start);
    const mockStart = base.due
      ? add(base.due, -Math.max(1, base.margin))
      : base.start;
    extra(
      "Simulacro",
      Math.round(mock * 60),
      mockStart < base.start ? base.start : mockStart,
    );
  }
  return rows;
}
// Build cumulative capacity only as far as the visible deadlines require.
export function riskIndex(s: State, from: string) {
  const counts = progressByGoal(s);
  const fixed = new Set(
    s.goals.filter((g) => g.fixed && active(s, g)).map((g) => g.id),
  );
  const occupied = new Map<string, Slot[]>();
  for (const slot of s.slots)
    if (fixed.has(slot.g)) {
      const list = occupied.get(slot.date) ?? [];
      list.push(slot);
      occupied.set(slot.date, list);
    }
  const logged = new Map<string, number>();
  for (const row of s.log)
    logged.set(row.date, (logged.get(row.date) ?? 0) + row.m);
  const prefix = [0];
  function until(date: string) {
    const days = Math.max(0, Math.min(3660, distance(date, from) + 1));
    while (prefix.length <= days) {
      const day = add(from, prefix.length - 1);
      const blocks = (occupied.get(day) ?? []).sort((a, b) => a.h - b.h);
      let free = 0;
      for (const [a, b] of ranges(s, day)) {
        let cursor = a;
        for (const x of blocks) {
          if (x.h >= b) break;
          free += Math.max(0, x.h - cursor);
          cursor = Math.max(cursor, x.h + x.m);
        }
        free += Math.max(0, b - cursor);
      }
      prefix.push(
        prefix.at(-1)! + Math.max(0, free - s.reserve - (logged.get(day) ?? 0)),
      );
    }
    return prefix[days]!;
  }
  const demands = s.goals
    .filter(
      (g) =>
        g.due && !g.fixed && active(s, g) && (counts.get(g.id) ?? 0) < g.total,
    )
    .map((g) => ({
      id: g.id,
      by: deadline(g),
      start: g.finalReview ? deadline(g) : g.start,
      cost: minutes(
        g.auto ? { ...g, rate: learned(s, g) } : g,
        g.total - (counts.get(g.id) ?? 0),
      ),
    }))
    .sort((a, b) => a.by.localeCompare(b.by));
  const status = new Map<string, string>();
  let burden = 0;
  for (let i = 0; i < demands.length;) {
    const by = demands[i]!.by;
    let j = i;
    while (j < demands.length && demands[j]!.by === by)
      burden += demands[j++]!.cost;
    const free = until(by);
    for (; i < j; i++) {
      const row = demands[i]!;
      const own =
        free - (row.start && row.start > from ? until(add(row.start, -1)) : 0);
      status.set(
        row.id,
        burden > free || row.cost > own
          ? "No llegas"
          : burden > free * 0.8 || row.cost > own * 0.8
            ? "Vas justo"
            : "Vas bien",
      );
    }
  }
  return (g: Goal) =>
    status.get(g.id) ??
    (g.fixed ? "Día fijo" : g.due ? "Sin estimación" : "Sin fecha");
}
export function reduceReviews(s: State, scope: string) {
  const goals = new Map(s.goals.map((g) => [g.id, g]));
  const rated = new Set(
    s.log.filter((l) => l.rating === "Bien").map((l) => l.g),
  );
  const bundles = new Set(
    [...rated].map((id) => goals.get(id)?.bundle).filter(Boolean),
  );
  const counts = progressByGoal(s);
  return {
    ...s,
    goals: s.goals.map((g) => {
      if (
        g.phase !== "Repaso" ||
        !active(s, g) ||
        (scope && scope !== g.area && scope !== g.id)
      )
        return g;
      if (!(
        rated.has(g.id) ||
        (g.related && rated.has(g.related)) ||
        (g.bundle && bundles.has(g.bundle))
      ))
        return g;
      const completed = counts.get(g.id) ?? 0;
      return { ...g, total: completed + Math.ceil((g.total - completed) / 2) };
    }),
  };
}
export function academyRows(
  text: string,
  area: string,
  year: number,
  s: State,
) {
  let month = 0;
  const seen = new Set<string>();
  const titleKey = (name: string) =>
    name.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("es");
  const existing = new Map(
    s.goals
      .filter((g) => g.academy && g.area === area)
      .map((g) => [titleKey(g.name), g]),
  );
  return text
    .trim()
    .split(/\r?\n/)
    .map((line, i) => {
      const [name, quantity, when, ...rest] = line
        .split(";")
        .map((c) => c.trim());
      const match = when?.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/);
      const units = quantity?.match(/^(\d+)\s+(.+)$/);
      if (
        !name ||
        !match ||
        rest.length ||
        (quantity && !units) ||
        seen.has(titleKey(name))
      )
        throw Error("Revisa la fila " + (i + 1) + " y usa títulos distintos.");
      seen.add(titleKey(name));
      if (match[3]) year = +match[3];
      else if (month === 12 && +match[2]! === 1) year++;
      month = +match[2]!;
      const due =
        year +
        "-" +
        match[2]!.padStart(2, "0") +
        "-" +
        match[1]!.padStart(2, "0");
      const old = existing.get(titleKey(name));
      const total = units ? +units[1]! : 180,
        unit = units ? units[2]! : "minutos";
      if (!Number.isSafeInteger(total) || total < 1 || total > 10000000)
        throw Error("Cantidad inválida en la fila " + (i + 1));
      if (old && (old.total !== total || old.unit !== unit))
        throw Error(
          name +
            " ha cambiado de cantidad. Revisa la parte manualmente para conservar el progreso.",
        );
      return {
        old,
        g: {
          ...(old ?? blank(area)),
          area,
          name,
          total,
          unit,
          rate: old?.rate ?? (/^minutos?$/i.test(unit) ? 60 : 12),
          due,
          academy: true,
        },
      };
    });
}
export function applyPlan(s: State, p: ReturnType<typeof simulate>) {
  return validate({
    ...s,
    slots: p.slots,
    history: [s.slots, ...s.history].slice(0, 10),
  });
}
export function undo(s: State, day: string) {
  const past = s.slots.filter((x) => x.date < day);
  const retained = new Set([...past, ...s.log].map((x) => x.id));
  const next = {
    ...s,
    history: s.history.slice(1),
    slots: [
      ...past,
      ...(s.history[0] ?? []).filter(
        (x) => x.date >= day && !retained.has(x.id),
      ),
    ],
  };
  return { ...next, slots: normalize(next, day) };
}
export function backlog(s: State, day = today(), counts = progressByGoal(s)) {
  const resolved = new Set([...s.closed, ...s.log.map((l) => l.id)]);
  const open = new Set(
    s.goals
      .filter((g) => active(s, g) && (counts.get(g.id) ?? 0) < g.total)
      .map((g) => g.id),
  );
  return s.slots.filter(
    (x) => x.date < day && !resolved.has(x.id) && open.has(x.g),
  );
}
export function remember(s: State, g: Goal, rating: string, date: string) {
  if (!rating) return s;
  const source = g.related || g.id;
  const intervals =
    rating === "Mal" ? [1, 2, 3, 7] : g.phase === "Recuerdo" ? [] : [1, 3, 7];
  const goals = [...s.goals];
  for (const d of intervals) {
    const start = add(date, d);
    if (
      (g.due && start > g.due) ||
      goals.some((x) => x.related === source && x.start === start)
    )
      continue;
    goals.push({
      ...blank(g.area),
      related: source,
      courseId: g.courseId,
      materialId: g.materialId,
      bundle: g.bundle || source,
      subject: g.subject || g.name,
      name:
        "Recordar · " + (s.goals.find((t) => t.id === source)?.name || g.name),
      phase: "Recuerdo",
      unit: "minutos",
      total: 5,
      rate: 60,
      start,
      due: start,
      priority: rating === "Mal" ? 4 : 2,
    });
  }
  return { ...s, goals };
}
export const remaining = (s: State, g: Goal) =>
  Math.max(0, g.total - done(s, g.id));
export function rangeStart(s: State, x: Slot) {
  const day = today();
  const g = s.goals.find((g) => g.id === x.g)!;
  const start =
    done(s, g.id) +
    sum(
      s.slots.filter(
        (y) =>
          y.g === x.g &&
          y.date >= day &&
          (y.date < x.date || (y.date === x.date && y.h < x.h)),
      ),
      (y) => y.q,
    ) +
    (g.unit === "páginas" ? (g.firstPage ?? 1) : 1);
  return start;
}
export function rangeLabel(s: State, x: Slot) {
  const g = s.goals.find((g) => g.id === x.g)!;
  const start = rangeStart(s, x);
  return g.unit === "minutos"
    ? duration(x.q)
    : g.unit + " " + start + "–" + (start + x.q - 1);
}
