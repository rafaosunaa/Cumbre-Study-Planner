import { ChevronLeft, ChevronRight } from "lucide-react";
import { add, weekday, type State } from "../domain/model.ts";
import { days } from "./forms.tsx";
import { color } from "../domain/study.ts";
export const duration = (m: number) =>
  m < 60
    ? m + " min"
    : Math.floor(m / 60) + " h " + (m % 60 ? (m % 60) + " min" : "");

type CalendarProps = {
  date: string;
  range: number;
  week: string[];
  span: (range: number) => void;
  pick: (date: string) => void;
  slots: State["slots"];
  log: State["log"];
  exams: State["exams"];
  goals: State["goals"];
};
export function CalendarGrid({
  date,
  range,
  week,
  span,
  pick,
  slots,
  log,
  exams,
  goals,
}: CalendarProps) {
  const dates =
    range === 1
      ? [date]
      : range === 7
        ? week
        : Array.from({ length: 31 }, (_, i) =>
            add(date.slice(0, 8) + "01", i),
          ).filter((d) => d.slice(0, 7) === date.slice(0, 7));

  const totals = new Map(
    dates.map((d) => [d, { minutes: 0, colors: new Set<string>() }]),
  );
  const examDates = new Set(exams.map((e) => e.date));
  if (range > 1) {
    const byId = new Map(goals.map((g) => [g.id, g]));
    for (const x of slots) {
      const day = totals.get(x.date);
      if (!day) continue;
      day.minutes += x.m;
      day.colors.add(color(byId.get(x.g)!));
    }
    for (const x of log) {
      const day = totals.get(x.date);
      if (day) day.minutes += x.m;
    }
  }
  return (
    <>
      {" "}
      <div className="actions">
        <button
          aria-label="Anterior"
          onClick={() =>
            pick(
              range === 31
                ? add(date.slice(0, 8) + "01", -1)
                : add(date, -range),
            )
          }
        >
          <ChevronLeft />
        </button>
        <input
          type="date"
          value={date}
          onChange={(e) => e.target.value && pick(e.target.value)}
        />
        <button
          aria-label="Siguiente"
          onClick={() =>
            pick(
              range === 31
                ? add(date.slice(0, 8) + "01", 31).slice(0, 8) + "01"
                : add(date, range),
            )
          }
        >
          <ChevronRight />
        </button>
        <select
          aria-label="Vista"
          value={range}
          onChange={(e) => span(+e.target.value)}
        >
          <option value={1}>Día</option>
          <option value={7}>Semana</option>
          <option value={31}>Mes</option>
        </select>
      </div>
      {range > 1 && (
        <div className="month">
          {days.map((d) => (
            <small key={d}>{d}</small>
          ))}
          {dates.map((d, i) => {
            const day = totals.get(d)!;
            return (
              <button
                key={d}
                style={{
                  gridColumnStart: i ? undefined : weekday(d) + 1,
                }}
                className={d === date ? "active" : ""}
                onClick={() => pick(d)}
              >
                {+d.slice(8)}
                {examDates.has(d) && (
                  <small className="exam-flag">Examen</small>
                )}
                <small>{duration(day.minutes)}</small>
                <div>
                  {[...day.colors].map((c) => (
                    <i className="area-dot" key={c} style={{ background: c }} />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
