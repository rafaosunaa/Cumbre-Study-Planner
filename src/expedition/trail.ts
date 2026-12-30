import { add, weekday, type State } from "../domain/model.ts";
import { ranges } from "../domain/planner.ts";
import { locationAt, landmarks } from "./routes.ts";
export function trail(s: State, day: string) {
  const days = new Map<string, { minutes: number; reviews: number }>();
  const activity = (d: string) => {
    const value = days.get(d) ?? { minutes: 0, reviews: 0 };
    days.set(d, value);
    return value;
  };
  for (const l of s.log) {
    if (l.date <= day && (l.m || l.q)) activity(l.date).minutes += l.m;
    const reviewed = new Set(l.card?.history.map((h) => h.date));
    for (const date of reviewed) if (date <= day) activity(date).reviews++;
  }
  const dates = Array.from(days.keys()).sort();
  const earned = (date: string) => {
    const v = days.get(date);
    return v ? 10 + Math.min(120, v.minutes) + Math.min(5, v.reviews) * 5 : 0;
  };
  const xp = dates.reduce((total, d) => total + earned(d), 0);
  const level = 1 + Math.floor(xp / 100);
  const scheduled = s.week.some(
    ([a, b], i) => b > a || s.extra[i]?.some(([a, b]) => b > a),
  );
  const required = (d: string) =>
    (!scheduled && !s.exceptions[d]) || ranges(s, d).length > 0;
  let streak = 0,
    best = 0,
    previous = "";
  function missed(until: string) {
    if (previous)
      for (let d = add(previous, 1); d < until; d = add(d, 1))
        if (required(d)) return true;
    return false;
  }
  for (const d of dates) {
    streak = missed(d) ? 1 : streak + 1;
    best = Math.max(best, streak);
    previous = d;
  }
  if (missed(day)) streak = 0;
  const monday = add(day, -weekday(day));
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = add(monday, i);
    return { date, studied: days.has(date), rest: !required(date) };
  });
  const coins =
    dates.reduce((sum, d) => {
      const entry = days.get(d)!;
      return sum + 5 + (entry.minutes >= 25 ? 10 : 0) + (entry.reviews ? 5 : 0);
    }, 0) +
    (level - 1) * 10;
  return {
    xp,
    coins,
    reviewedToday: days.get(day)?.reviews ?? 0,
    level,
    streak,
    best,
    week,
    active: week.filter((d) => d.studied).length,
    earned: earned(day),
    weekXP: week.reduce((n, d) => n + earned(d.date), 0),
    minutes: days.get(day)?.minutes ?? 0,
    rest: !required(day),
    total: dates.length,
    reviews: s.log.reduce(
      (n, l) => n + (l.card?.history.filter((h) => h.date <= day).length ?? 0),
      0,
    ),
    scoredReviews: [...days.values()].reduce(
      (n, d) => n + Math.min(5, d.reviews),
      0,
    ),
    longest: [...days.values()].reduce((max, d) => Math.max(max, d.minutes), 0),
  };
}
export function award(before: State, after: State, day: string) {
  if (after.hideTrail || after.log.length < before.log.length) return "";
  const a = trail(before, day),
    b = trail(after, day);
  if (b.xp <= a.xp) return "";
  const from = locationAt(a.xp),
    to = locationAt(b.xp);
  return (
    " · +" +
    (b.xp - a.xp) +
    " XP" +
    (b.coins > a.coins ? " · +" + (b.coins - a.coins) + " monedas" : "") +
    (to.done && !from.done
      ? " · ¡Cima conquistada!"
      : to.route > from.route
        ? " · ¡Mapa desbloqueado! " + to.name
        : "") +
    (b.level > a.level
      ? " · ¡Nivel " +
        b.level +
        "! " +
        (to.done ? "Cima" : landmarks[to.route]?.[to.index])
      : b.active >= after.target && a.active < after.target
        ? " · ¡Meta semanal conseguida!"
        : "")
  );
}
