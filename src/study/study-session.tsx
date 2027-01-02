import { useMemo, useState } from "react";
import { Focus, readTimer, studyKey } from "./focus.tsx";
import { active } from "../domain/planner.ts";
import {
  blank,
  clock,
  done,
  progressByGoal,
  id,
  today,
  type State,
  type Slot,
} from "../domain/model.ts";
import { Form, Field, type Commit } from "./forms.tsx";
import { record } from "./plan.tsx";
import { ask } from "../ui/messages.ts";
import { timerKey } from "../data/storage.ts";

function options(s: State, day: string) {
  const counts = progressByGoal(s);
  const goals = s.goals.filter(
    (g) => active(s, g) && (counts.get(g.id) ?? 0) < g.total,
  );
  const byId = new Map(goals.map((g) => [g.id, g]));
  const sessions = s.slots
    .filter((x) => x.date === day && byId.has(x.g))
    .sort((a, b) => a.h - b.h);
  const scheduled = new Set(sessions.map((x) => x.g));
  const name = (key: string) => {
    const g = byId.get(key)!;
    return [g.subject, g.name].filter(Boolean).join(" · ");
  };
  return [
    ...sessions.map((x) => ({
      value: "slot:" + x.id,
      x,
      label: clock(x.h) + " · " + name(x.g),
    })),
    ...goals
      .filter((g) => !scheduled.has(g.id))
      .map((g) => ({
        value: "goal:" + g.id,
        label: name(g.id),
        x: {
          id: id(),
          date: day,
          h: 0,
          m: 0,
          q: g.total - (counts.get(g.id) ?? 0),
          g: g.id,
          lock: false,
        } as Slot,
      })),
  ];
}
export function StudySession({ s, commit }: { s: State; commit: Commit }) {
  const day = today();
  const items = useMemo(() => options(s, day), [s, day]);
  const [choice, choose] = useState(() => readTimer(studyKey())?.choice ?? "");
  const [measured, finish] = useState<number>();
  const [generation, reset] = useState(0);
  const target = items.find((item) => item.value === choice)?.x;
  const goal = s.goals.find((g) => g.id === target?.g);
  const areas = s.areas.filter((a) => a.status === "Activa");
  const picker = (
    <label className="wide study-picker">
      {measured === undefined ? "¿Qué vas a estudiar?" : "Asignar el tiempo a"}
      <select
        value={target ? choice : ""}
        onChange={(event) => choose(event.target.value)}
      >
        <option value="">Estudio libre</option>
        {items.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
      {choice && !target && (
        <small role="alert">
          La tarea ya no está disponible. Elige otra o guarda como estudio
          libre.
        </small>
      )}
      {!target && measured === undefined && (
        <small>
          Al terminar podrás elegir un objetivo o anotar lo que hiciste.
        </small>
      )}
    </label>
  );
  const clear = () => {
    try {
      localStorage.removeItem(studyKey());
    } catch {
      /* Storage is optional */
    }
  };
  if (measured === undefined)
    return (
      <Focus
        key={generation}
        s={s}
        x={target}
        choice={choice}
        picker={picker}
        finish={finish}
      />
    );
  const remaining = goal ? goal.total - done(s, goal.id) : 0;
  return (
    <div className="study-result">
      <h3>¿Qué has completado?</h3>
      <p>
        Revisa los minutos de estudio. Las pausas y los descansos ya están
        descontados.
      </p>
      <Form
        label="Guardar sesión"
        submit={async (v) => {
          const m = Number(v.m);
          if (!Number.isSafeInteger(m) || m < 1)
            throw Error("Introduce minutos enteros positivos.");
          const day = today();
          let next: State;
          if (target && goal) {
            const live = options(s, day).find(
              (item) => item.value === choice,
            )?.x;
            if (!live || live.g !== goal.id)
              throw Error("La sesión ha cambiado. Selecciona otra tarea.");
            const remaining = goal.total - done(s, live.g);
            const q = Number(v.q);
            if (!Number.isSafeInteger(q) || q < 1)
              throw Error("Introduce una cantidad entera positiva.");
            if (q > remaining)
              throw Error(
                "Quedan " +
                  remaining +
                  " " +
                  goal.unit +
                  ". Revisa la cantidad.",
              );
            if (
              s.slots.some((row) => row.id === live.id) &&
              readTimer(timerKey(live.id))
            )
              throw Error(
                "Esta tarea tiene un cronómetro pausado. Termina ese bloque primero o guarda este como estudio libre.",
              );
            next = record(s, live, q, m, day);
          } else {
            if (!v.task?.trim()) throw Error("Escribe qué has completado.");
            if (!v.area)
              throw Error("Necesitas un área activa para guardar esta sesión.");
            const task = {
              ...blank(v.area),
              name: v.task.trim(),
              unit: "minutos",
              total: m,
              rate: 60,
              start: day,
            };
            next = {
              ...s,
              goals: [...s.goals, task],
              log: [...s.log, { id: id(), date: day, m, q: m, g: task.id }],
            };
          }
          next = {
            ...next,
            log: [
              ...next.log.slice(0, -1),
              { ...next.log.at(-1)!, note: v.note?.trim() },
            ],
          };
          if (
            (await commit(
              next,
              "Sesión guardada · " + m + " min de estudio",
            )) !== false
          )
            clear();
        }}
      >
        {picker}
        <Field
          label="Minutos reales"
          name="m"
          type="number"
          min={1}
          value={measured || ""}
        />
        {goal && target ? (
          <Field
            key={choice}
            label={"Avance en " + goal.unit + " (quedan " + remaining + ")"}
            name="q"
            min={1}
            type="number"
            value={goal.unit === "minutos" ? Math.min(measured, remaining) : ""}
          />
        ) : (
          <>
            <label>
              Área
              <select name="area" required>
                {areas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="wide">
              Actividad completada
              <input
                name="task"
                required
                placeholder="Ej. Ejercicios de integrales"
              />
              <small>
                Se guardará como actividad terminada, sin añadir trabajo
                pendiente.
              </small>
            </label>
          </>
        )}
        <label className="wide">
          Notas (opcional)
          <textarea name="note" rows={2} placeholder="¿Dónde te quedaste?" />
        </label>
      </Form>
      <div className="actions">
        <button onClick={() => finish(undefined)}>
          Volver al temporizador
        </button>
        <button
          onClick={async () => {
            if (await ask("¿Descartar esta sesión sin guardar sus minutos?")) {
              clear();
              choose("");
              reset((n) => n + 1);
              finish(undefined);
            }
          }}
        >
          Descartar
        </button>
      </div>
    </div>
  );
}
