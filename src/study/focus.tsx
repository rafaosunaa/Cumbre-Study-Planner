import { timerKey } from "../data/storage.ts";
import { Landscape, useAscent } from "../expedition/landscape.tsx";
import { span } from "../expedition/routes.ts";
import { starter } from "../expedition/expedition.ts";
import { trail } from "../expedition/trail.ts";
import { today } from "../domain/model.ts";
import { useMemo, useEffect, useState, type ReactNode } from "react";
import { FileLink } from "../library/courses.tsx";
import type { State, Slot } from "../domain/model.ts";
import { rangeStart, rangeLabel } from "../domain/study.ts";
function timerValue(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function storeTimer(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* The running timer remains in memory. */
  }
}
type Timer = {
  key: string;
  minutes: number;
  start: number;
  elapsed: number;
  round: number;
  rest: boolean;
  studied: number;
  choice?: string;
};
export const studyKey = () => timerKey("quick:study");
export function readTimer(key: string): Timer | undefined {
  try {
    const saved = JSON.parse(timerValue(key) ?? "null");
    if (
      saved?.key === key &&
      [-1, 10, 25, 50].includes(saved.minutes) &&
      typeof saved.rest === "boolean" &&
      (!saved.rest ||
        (saved.round > 0 && (saved.minutes === 25 || saved.minutes === 50))) &&
      (saved.choice === undefined || typeof saved.choice === "string") &&
      [saved.start, saved.studied, saved.round, saved.elapsed].every(
        (v) => Number.isSafeInteger(v) && v >= 0,
      )
    )
      return saved;
  } catch {
    /* Ignore incomplete timers after a storage interruption. */
  }
}
export function Focus({
  s,
  x,
  finish,
  picker,
  choice,
}: {
  s: State;
  x?: Slot;
  picker?: ReactNode;
  choice?: string;
  finish: (minutes: number) => void;
}) {
  const key = picker || !x ? studyKey() : timerKey(x.id);
  const [timer, set] = useState<Timer>(
    () =>
      readTimer(key) ?? {
        key,
        start: 0,
        minutes: 0,
        round: 0,
        rest: false,
        elapsed: 0,
        studied: 0,
      },
  );
  const [now, refresh] = useState(Date.now);
  useEffect(() => {
    if (!timer.minutes) return;
    const snapshot = JSON.stringify(timer);
    storeTimer(key, snapshot);
    if (!timer.start) return;
    const pauseOnExit = (event?: PageTransitionEvent) => {
      const paused = {
        ...timer,
        start: 0,
        elapsed: timer.elapsed + Math.max(0, Date.now() - timer.start),
      };
      // The browser can restore this same React tree from its back/forward cache.
      if (timerValue(key) !== snapshot) return;
      storeTimer(key, JSON.stringify(paused));
      if (event?.persisted) set(paused);
    };
    window.addEventListener("pagehide", pauseOnExit);
    return () => {
      window.removeEventListener("pagehide", pauseOnExit);
      pauseOnExit();
    };
  }, [timer, key]);
  const free = timer.minutes === -1;
  const limit = free
    ? Infinity
    : (timer.rest
        ? timer.round % 4 === 0
          ? 20
          : timer.minutes / 5
        : timer.minutes) * 60000;
  const elapsed = Math.min(
    limit,
    timer.elapsed + (timer.start ? Math.max(0, now - timer.start) : 0),
  );
  const left = free ? Infinity : Math.ceil((limit - elapsed) / 1000),
    display = free ? Math.floor(elapsed / 1000) : left,
    total = timer.studied + (timer.rest ? 0 : elapsed);
  const ticking = !!timer.start && left > 0;
  useEffect(() => {
    if (!ticking) return;
    const handle = setInterval(() => refresh(Date.now()), 500);
    return () => clearInterval(handle);
  }, [ticking]);
  const day = today();
  const stats = useMemo(() => trail(s, day), [s, day]);
  const projected =
    Math.min(Math.max(0, 120 - stats.minutes), total / 60000) +
    (total > 0 && !stats.earned ? 10 : 0);
  // Preview movement without unlocking a map or committing unconfirmed minutes.
  const ceiling = (Math.floor(stats.xp / span) + 1) * span - 0.01;
  const preview = useAscent(
    Math.min(ceiling, stats.xp + projected),
    !timer.start || timer.rest || !left,
  );
  const paused = !!timer.minutes && !timer.rest && (!timer.start || !left);
  const goal = s.goals.find((g) => g.id === x?.g);
  const material = s.materials.find((m) => m.id === goal?.materialId);
  const prior = useMemo(() => {
    if (!goal) return;
    let latest: State["log"][number] | undefined;
    for (const entry of s.log) {
      if (
        entry.g === goal.id &&
        entry.note &&
        (!latest || entry.date >= latest.date)
      )
        latest = entry;
    }
    return latest;
  }, [s.log, goal]);
  function start(minutes: number) {
    const time = Date.now();
    refresh(time);
    set({
      ...timer,
      minutes,
      choice,
      rest: false,
      elapsed: 0,
      start: time,
      studied: total,
    });
  }
  return (
    <div className="focus">
      {!s.hideTrail && (!picker || !!timer.minutes) && (
        <>
          <div className="map-view">
            <Landscape
              h={s.explorer ?? starter}
              xp={preview}
              paused={paused}
              walking={ticking && !timer.rest}
              rest={timer.rest}
            />
          </div>
          <small className="projection">
            {timer.rest
              ? "Descanso en la ruta"
              : timer.minutes
                ? (!left
                    ? "Ronda completada · +"
                    : paused
                      ? "En pausa · +"
                      : "Avance previsto · +") +
                  Math.floor(projected) +
                  " XP al registrar"
                : (s.explorer?.name ?? starter.name) +
                  " · Nivel " +
                  stats.level}
          </small>
        </>
      )}
      {!timer.minutes && picker}
      {goal && x ? (
        <>
          {(!picker || !!timer.minutes) && (
            <h2>{[goal.subject, goal.name].filter(Boolean).join(" · ")}</h2>
          )}
          <p>{rangeLabel(s, x)}</p>
          {material && (
            <FileLink
              m={material}
              start={goal.unit === "páginas" ? rangeStart(s, x) : 1}
            />
          )}
          {prior && <p>Tu última nota · {prior.note}</p>}
        </>
      ) : timer.minutes ? (
        <h2>Estudio libre</h2>
      ) : null}
      {!!timer.minutes && <small>Al cerrar se pausa el cronómetro.</small>}
      {!timer.minutes || (!left && timer.minutes === 10) ? (
        <>
          <p>
            {timer.minutes
              ? "¿Quieres seguir? El tiempo ya cuenta."
              : "Elige cómo medir tu sesión."}
          </p>
          <div className="time-modes">
            <button
              className="primary"
              aria-label="Pomodoro"
              onClick={() => start(25)}
            >
              Pomodoro<small>25 min + 5 de descanso</small>
            </button>
            <button aria-label="Cronómetro" onClick={() => start(-1)}>
              Cronómetro<small>Sin límite de tiempo</small>
            </button>
            <button onClick={() => start(50)}>
              Bloque largo<small>50 min + 10 de descanso</small>
            </button>
            <button aria-label="Arranque de 10 min" onClick={() => start(10)}>
              Arranque de 10 min<small>Una ronda corta</small>
            </button>
          </div>
        </>
      ) : (
        <>
          <b>
            {free
              ? "Cronómetro"
              : timer.rest
                ? "Descanso"
                : "Ronda " + (timer.round + 1)}
          </b>
          <h1 role="timer">
            {String(Math.floor(display / 60)).padStart(2, "0")}:
            {String(display % 60).padStart(2, "0")}
          </h1>
          {left ? (
            <button
              className="primary"
              onClick={() => {
                const time = Date.now();
                refresh(time);
                set({
                  ...timer,
                  elapsed:
                    timer.elapsed +
                    (timer.start ? Math.max(0, time - timer.start) : 0),
                  start: timer.start ? 0 : time,
                });
              }}
            >
              {timer.start ? "Pausar" : picker ? "Reanudar" : "Continuar"}
            </button>
          ) : (
            <button
              className="primary"
              onClick={() =>
                timer.rest
                  ? start(timer.minutes)
                  : set({
                      ...timer,
                      rest: true,
                      round: timer.round + 1,
                      studied: total,
                      elapsed: 0,
                      start: Date.now(),
                    })
              }
            >
              {timer.rest
                ? "Otra ronda"
                : (timer.round + 1) % 4 === 0
                  ? "Descanso largo · 20 min"
                  : "Descansar"}
            </button>
          )}
        </>
      )}
      {!!timer.minutes && (
        <small className="study-total">
          Estudio efectivo · {Math.floor(total / 60000)} min{" "}
          {Math.floor(total / 1000) % 60} s
        </small>
      )}
      {timer.minutes !== 0 && (
        <button
          onClick={() => {
            const spent = Math.min(
              limit,
              timer.elapsed +
                (timer.start ? Math.max(0, Date.now() - timer.start) : 0),
            );
            const actual = timer.studied + (timer.rest ? 0 : spent);
            storeTimer(
              key,
              JSON.stringify({ ...timer, start: 0, elapsed: spent }),
            );
            finish(actual ? Math.max(1, Math.round(actual / 60000)) : 0);
          }}
        >
          Terminar
        </button>
      )}
    </div>
  );
}
