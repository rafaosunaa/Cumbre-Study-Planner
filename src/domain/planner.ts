import {
  add,
  nearInteger,
  progressByGoal,
  minutes,
  validate,
  weekday,
  type State,
  type Slot,
  type Goal,
} from "./model.ts";
export const hours = (s: State, d: string) =>
  s.exceptions[d] ?? s.week[weekday(d)] ?? ([0, 0] as [number, number]);
export function ranges(s: State, d: string) {
  const windows = [
    hours(s, d),
    ...(s.exceptions[d] ? (s.special[d] ?? []) : (s.extra[weekday(d)] ?? [])),
  ]
    .filter(([a, b]) => b > a)
    .sort(([a], [b]) => a - b);
  const result: [number, number][] = [];
  for (const [a, b] of windows) {
    const prev = result.at(-1);
    if (prev && a <= prev[1]) prev[1] = Math.max(prev[1], b);
    else result.push([a, b]);
  }
  return result;
}
export const capacity = (s: State, d: string) =>
  Math.max(0, ranges(s, d).reduce((t, [a, b]) => t + b - a, 0) - s.reserve);
export function deadline(g: Goal) {
  if (!g.due || g.phase === "Recuerdo") return g.due;
  const margin = ["Repaso", "Simulacro"].includes(g.phase) ? 0 : g.margin;
  return add(g.due, -margin - (g.kind === "Examen" ? 1 : 0));
}
export function learned(s: State, g: Goal) {
  const index = new Map(s.goals.map((p) => [p.id, p]));
  const recent = s.log
    .filter((l) => {
      const part = index.get(l.g);
      return (
        l.q &&
        l.m &&
        part &&
        part.unit === g.unit &&
        (part.id === g.id ||
          (g.subject && part.subject === g.subject && part.area === g.area))
      );
    })
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-5)
    .map((l) => (60 * l.q * (index.get(l.g)?.factor ?? 1)) / l.m)
    .sort((a, b) => a - b);
  return recent.length
    ? Math.max(
        0.01,
        Math.min(
          6000,
          (recent[Math.floor(recent.length / 2)]! +
            recent[Math.floor((recent.length - 1) / 2)]!) /
            2,
        ),
      )
    : g.rate;
}
export function active(s: State, g: Goal) {
  const a = s.areas.find((x) => x.id === g.area)!;
  return (
    !g.cancel &&
    (a.status === "Activa" || (a.status === "Pausada" && !!g.fixed))
  );
}
export function normalize(s: State, from: string, counts = progressByGoal(s)) {
  const left = new Map(
    s.goals.map((g) => [g.id, g.total - (counts.get(g.id) ?? 0)]),
  );
  return [...s.slots]
    .sort(
      (a, b) =>
        Number(b.lock) - Number(a.lock) ||
        a.date.localeCompare(b.date) ||
        a.h - b.h,
    )
    .flatMap((x) => {
      if (x.date < from) return [x];
      const q = Math.min(left.get(x.g)!, x.q);
      left.set(x.g, left.get(x.g)! - q);
      return q ? [{ ...x, q, m: Math.ceil((x.m * q) / x.q) }] : [];
    });
}
export function simulate(
  input: State,
  from: string,
  n: number,
  scope = "",
  early = false,
  priorityFirst = false,
) {
  const s = validate(input);
  if (!Number.isInteger(n) || n < 1 || n > 366 || add(from, 0) !== from)
    throw Error("Horizonte inválido");
  const counts = progressByGoal(s);
  const excluded = new Set<string>();
  const warnings: string[] = [];
  for (const g of s.goals) {
    if (g.auto) g.rate = learned(s, g);
    if (
      g.due &&
      active(s, g) &&
      !g.fixed &&
      (counts.get(g.id) ?? 0) < g.total
    ) {
      const horizon = 1 + (Date.parse(g.due) - Date.parse(from)) / 86400000;
      if (horizon > 3660) {
        excluded.add(g.id);
        warnings.push(
          g.name +
            " · El plazo supera diez años. Revisa la fecha límite. Se conserva su planificación.",
        );
      } else n = Math.max(n, horizon);
    }
  }

  const dates = Array.from({ length: n }, (_, i) => add(from, i));
  const goals = new Map(s.goals.map((g) => [g.id, g]));
  const area = (g: Goal) => s.areas.find((a) => a.id === g.area)!;
  const selected = (g: Goal) =>
    !excluded.has(g.id) && (!scope || g.area === scope || g.id === scope);
  const horizon = new Set(dates);
  const kept = normalize(s, from, counts).filter(
    (x) =>
      x.lock ||
      !active(s, goals.get(x.g)!) ||
      !horizon.has(x.date) ||
      !selected(goals.get(x.g)!),
  );
  const left = new Map(
    s.goals.map((g) => [g.id, g.total - (counts.get(g.id) ?? 0)]),
  );
  const finish = new Map<string, string>();
  const usedIds = new Set([...s.log, ...kept].map((x) => x.id));
  const spent = new Map<string, number>();
  for (const l of s.log) {
    if (l.q && (finish.get(l.g) ?? "") < l.date) finish.set(l.g, l.date);
    spent.set(l.date, (spent.get(l.date) ?? 0) + l.m);
  }
  const locked = new Map<string, Slot[]>();
  for (const x of kept)
    if (x.date >= from) {
      if (active(s, goals.get(x.g)!)) {
        const list = locked.get(x.date) ?? [];
        list.push(x);
        locked.set(x.date, list);
      }
      left.set(x.g, left.get(x.g)! - x.q);
      if ((finish.get(x.g) ?? "") < x.date) finish.set(x.g, x.date);
    }

  const days = dates.map((date) => {
    const occupied = (locked.get(date) ?? []).sort((a, b) => a.h - b.h);
    let last = 0;
    for (const x of occupied) {
      if (x.h < last)
        warnings.push(date + " · Solapamiento de sesiones conservadas");
      last = Math.max(last, x.h + x.m);
    }
    let used = spent.get(date) ?? 0;
    const gaps: [number, number][] = [];
    function gap(start: number, end: number) {
      const skip = Math.min(end - start, used);
      used -= skip;
      if (start + skip < end) gaps.push([start + skip, end]);
    }
    for (const [start, end] of ranges(s, date)) {
      let cursor = start;
      for (const x of occupied) {
        if (x.h > cursor && cursor < end) gap(cursor, Math.min(x.h, end));
        cursor = Math.max(cursor, x.h + x.m);
      }
      if (cursor < end) gap(cursor, end);
    }
    return {
      date,
      gaps,
      free: Math.max(0, gaps.reduce((n, [a, b]) => n + b - a, 0) - s.reserve),
    };
  });
  const work = s.goals.filter((g) => selected(g) && active(s, g) && !g.fixed);
  const prerequisites = new Set(work.map((g) => g.dep).filter(Boolean));
  const limits = new Map(work.map((g) => [g.id, deadline(g)]));
  const can = (g: Goal, d: string) =>
    d >= g.start &&
    (!g.finalReview || d === limits.get(g.id)) &&
    (!g.due || d <= limits.get(g.id)!);
  const remaining = (g: Goal) => left.get(g.id)!;
  // Future days are unchanged until visited. Subtract each day's capacity once.
  const available = (g: Goal, day: (typeof days)[number]) => {
    if (!can(g, day.date)) return 0;
    const units = (m: number) =>
      Math.floor(nearInteger((m * g.rate) / (60 * g.factor)));
    return Math.min(
      units(day.free),
      day.gaps.reduce((sum, [a, b]) => sum + units(b - a), 0),
    );
  };
  const totals = new Map(
    work.map((g) => {
      const v = { free: 0, days: 0, units: 0 };
      for (const d of days)
        if (can(g, d.date)) {
          const q = available(g, d);
          v.free += d.free;
          v.units += q;
          if (q) v.days++;
        }
      return [g, v];
    }),
  );
  const proposed: Slot[] = [];
  for (const day of days) {
    const { date } = day;
    const eligible = work.filter(
      (g) =>
        remaining(g) &&
        can(g, date) &&
        (!g.dep || (!left.get(g.dep) && (finish.get(g.dep) ?? "") < date)),
    );
    const groups = new Map<string, number>();
    const group = (g: Goal) => g.bundle + "|" + limits.get(g.id);
    for (const g of work)
      if (g.bundle)
        groups.set(
          group(g),
          (groups.get(group(g)) ?? 0) + minutes(g, remaining(g)),
        );
    const slack = (g: Goal) =>
      totals.get(g)!.free -
      (g.bundle ? groups.get(group(g))! : minutes(g, remaining(g)));
    const slackByGoal = new Map(eligible.map((g) => [g.id, slack(g)]));
    eligible.sort(
      (a, b) =>
        (priorityFirst ? b.priority - a.priority : 0) ||
        Number(!!b.due) - Number(!!a.due) ||
        slackByGoal.get(a.id)! - slackByGoal.get(b.id)! ||
        b.priority - a.priority ||
        area(b).priority - area(a).priority ||
        a.id.localeCompare(b.id),
    );
    const targets = new Map<Goal, number>();
    for (const g of work) {
      if (!remaining(g) || !can(g, date)) continue;
      const v = totals.get(g)!;
      const q = available(g, day);
      const target =
        early || prerequisites.has(g.id) || g.phase === "Recuerdo"
          ? remaining(g)
          : Math.ceil(remaining(g) / Math.max(1, v.days));
      v.free -= day.free;
      v.units -= q;
      if (q) v.days--;
      targets.set(g, Math.max(target, remaining(g) - v.units));
    }
    for (const g of eligible) {
      if (!day.free) break;
      let target = targets.get(g)!;
      for (const gap of day.gaps) {
        const avail = Math.min(day.free, gap[1] - gap[0]);
        let q = Math.min(
          target,
          Math.floor(nearInteger((avail * g.rate) / (60 * g.factor))),
        );
        while (q > 0 && minutes(g, q) > avail) q--;
        if (q < 1) continue;
        const m = minutes(g, q);
        let slotId =
          "s-" +
          g.id +
          "-" +
          date +
          "-" +
          gap[0] +
          "-" +
          (g.total - remaining(g));
        while (usedIds.has(slotId)) slotId += "-r";
        usedIds.add(slotId);
        proposed.push({
          id: slotId,
          date,
          g: g.id,
          q,
          m,
          h: gap[0],
          lock: false,
        });
        gap[0] += m;
        day.free -= m;
        target -= q;
        left.set(g.id, remaining(g) - q);
        if (date > (finish.get(g.id) ?? "")) finish.set(g.id, date);
      }
    }
  }
  const missing = work
    .filter((g) => remaining(g) > 0)
    .map((g) => ({ g, q: remaining(g), m: minutes(g, remaining(g)) }));
  for (const { g } of missing)
    if (g.dep && left.get(g.dep)) {
      const dep = goals.get(g.dep)!;
      if (!selected(dep) || !active(s, dep))
        warnings.push(
          g.name +
            " · Primero completa " +
            dep.name +
            " (inactivo o fuera de la selección).",
        );
    }
  return { slots: [...kept, ...proposed], proposed, missing, warnings };
}
