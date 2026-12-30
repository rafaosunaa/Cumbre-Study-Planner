import { decodeBytes } from "../data/binary.ts";
import { useState } from "react";
import { CalendarRange, ChartNoAxesColumn, ChevronRight } from "lucide-react";
import {
  type State,
  type Course,
  type Material,
  type Exam,
  done,
  minutes,
  sum,
  today,
  add,
  weekday,
} from "../domain/model.ts";
import { schedule, splitTopics, topics, levels } from "../domain/adapt.ts";
import { duration, applyPlan } from "../domain/study.ts";
import { active, simulate } from "../domain/planner.ts";
import { Diff } from "./plan.tsx";
import { Form, Field, days, type Commit } from "./forms.tsx";

type Week = State["extra"];
export function WrittenWeek({
  week,
  set,
}: {
  week: Week;
  set: (w: Week) => void;
}) {
  const [message, say] = useState("");
  return (
    <details className="wide coach">
      <summary>Escribir mi horario</summary>
      <label>
        Un grupo de días por línea
        <textarea
          rows={4}
          placeholder={
            "Lunes a viernes de 17 a 20\nSábado 9:30-12 y 16-18\nDomingo descanso"
          }
          onChange={() => say("")}
        />
      </label>
      <small>
        Usa horas de 24 h. Los días que omitas conservarán su horario.
      </small>
      <button
        type="button"
        className="active"
        onClick={(e) => {
          try {
            const w = schedule(
              e.currentTarget.parentElement!.querySelector("textarea")!.value,
              week,
            );
            set(w);
            say(
              "Revisa los tramos antes de guardar. Total semanal · " +
                duration(sum(w.flat(), ([a, b]) => b - a)),
            );
          } catch (err) {
            say((err as Error).message);
          }
        }}
      >
        Interpretar horario
      </button>
      <p role="status">{message}</p>
    </details>
  );
}
async function extract(m: Material) {
  if (m.text) return m.text;
  if (!m.data) throw Error("Pega el índice del recurso.");
  const data = decodeBytes(m.data);
  if (/\.txt$/i.test(m.filename ?? "")) return new TextDecoder().decode(data);
  if (!/\.pdf$/i.test(m.filename ?? ""))
    throw Error("Copia los títulos de la imagen en el área de temas.");
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = (
    await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
  ).default;
  const task = pdf.getDocument({ data });
  try {
    const doc = await task.promise;
    const outline = await doc.getOutline();
    if (outline?.length) return outline.map((x) => x.title).join("\n");
    let raw = "";
    for (let i = 1; i <= Math.min(12, doc.numPages); i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      raw +=
        content.items
          .map((x) => ("str" in x ? x.str + (x.hasEOL ? "\n" : " ") : ""))
          .join("") + "\n";
    }
    return raw;
  } finally {
    await task.destroy();
  }
}
export function TopicPlan({
  s,
  c,
  e,
  commit,
}: {
  s: State;
  c: Course;
  e: Exam;
  commit: Commit;
}) {
  const [input, type] = useState(""),
    [notice, say] = useState(""),
    [file, pick] = useState(""),
    [busy, wait] = useState(false);
  const [next, preview] = useState<State>();
  const files = s.materials.filter((m) => e.materials.includes(m.id));
  const m = files.find((t) => t.id === file);
  const result = next && simulate(next, today(), 7);
  const created = next?.goals.slice(s.goals.length) ?? [];
  return (
    <>
      <div hidden={!!next}>
        <Form
          label="Calcular carga"
          submit={(v) =>
            preview(
              topics(
                s,
                c,
                e,
                m,
                input,
                Number(v.level),
                Number(v.mastery),
                !!v.tech,
                !!v.order,
                Number(v.base),
                Number(v.review),
              ),
            )
          }
        >
          <b className="wide">
            {c.name} · {e.name}
          </b>
          {!!files.length && (
            <div className="wide coach">
              <label>
                Material del examen
                <select
                  value={file}
                  disabled={busy}
                  onChange={(ev) => {
                    pick(ev.target.value);
                    say("");
                  }}
                >
                  <option value="">Escribir o pegar índice</option>
                  {files.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </label>
              {m && (
                <button
                  disabled={busy}
                  type="button"
                  onClick={async () => {
                    wait(true);
                    try {
                      const found = splitTopics(await extract(m));
                      if (!found.length)
                        throw Error(
                          "Sin texto legible. Escribe el índice para continuar.",
                        );
                      type((v) =>
                        [...new Set([...v.split("\n"), ...found])]
                          .filter(Boolean)
                          .join("\n"),
                      );
                      say(
                        "Revisa los títulos detectados. En PDF se usan los marcadores o las primeras 12 páginas.",
                      );
                    } catch (err) {
                      say((err as Error).message);
                    } finally {
                      wait(false);
                    }
                  }}
                >
                  {busy ? "Leyendo…" : "Extraer temas"}
                </button>
              )}
              <small role="status">{notice}</small>
            </div>
          )}
          <label className="wide">
            Temas, uno por línea
            <textarea
              required
              rows={5}
              value={input}
              onChange={(e) => type(e.target.value)}
              placeholder={"Límites\nDerivadas | 90\nIntegrales"}
            />
            <small>
              Añade | y los minutos para indicar una duración exacta.
            </small>
          </label>
          <label>
            Nivel educativo
            <select name="level" required defaultValue="">
              <option disabled value="">
                Selecciona nivel
              </option>
              <option value=".8">ESO</option>
              <option value="1">Bachillerato o FP</option>
              <option value="1.25">Universidad</option>
              <option value="1.4">Oposición o posgrado</option>
            </select>
          </label>
          <label>
            Dominio actual
            <select name="mastery" defaultValue="1">
              <option value="1.5">Empiezo de cero</option>
              <option value="1">Tengo una base</option>
              <option value=".65">Solo repaso</option>
            </select>
          </label>
          <Field
            type="number"
            label="Minutos base por tema"
            name="base"
            min={1}
            value={45}
          />
          <label>
            <input type="checkbox" name="tech" /> Todo el temario es técnico
          </label>
          <small className="wide">
            Estimación orientativa por nivel y dominio. Los títulos o
            asignaturas técnicas reconocibles suman un 25 %. Redondeo a 5 min.
          </small>
          <Field
            label="Repaso el día anterior (min)"
            type="number"
            name="review"
            value={0}
          />
          <small>
            Si reservas un repaso, los temas deberán terminar antes de ese día.
            Si no cabe, verás el déficit.
          </small>
          <label className="wide">
            <input type="checkbox" name="order" /> Seguir el orden del índice.
            Cada tema comenzará como pronto el día siguiente a terminar el
            anterior.
          </label>
        </Form>
      </div>
      {next && result && (
        <>
          <h3>
            {created.filter((g) => !g.finalReview).length} temas ·{" "}
            {duration(sum(created, (g) => g.total))}
          </h3>
          {created.map((g) => (
            <div className="row" key={g.id}>
              <span>
                {g.name}
                <small>{g.notes}</small>
              </span>
              <b>{duration(g.total)}</b>
            </div>
          ))}
          <Diff result={result} s={next} />
          <div className="actions">
            <button onClick={() => preview(undefined)}>Ajustar temas</button>
            <button
              className="primary"
              onClick={() =>
                commit(applyPlan(next, result), "Temario planificado")
              }
            >
              Guardar temario y plan
            </button>
          </div>
        </>
      )}
    </>
  );
}
export function Insights({ s, course }: { s: State; course?: string }) {
  const goals = s.goals.filter(
    (g) => active(s, g) && (!course || course === g.courseId),
  );
  if (!goals.length) return null;
  const first = add(today(), -weekday(today()));
  const dates = days.map((_, i) => add(first, i));
  const ids = new Set(goals.map((g) => g.id));
  const slots = s.slots.filter((x) => ids.has(x.g) && x.date >= today());
  const logs = s.log.filter((x) => ids.has(x.g));
  const daily = dates.map((date) => ({
    date,
    real: sum(
      logs.filter((l) => l.date === date),
      (l) => l.m,
    ),
    plan: sum(
      slots.filter((x) => x.date === date),
      (x) => x.m,
    ),
  }));
  const max = Math.max(1, ...daily.map((d) => d.real + d.plan));
  const groups = new Map<string, typeof goals>();
  for (const g of goals) {
    const k = g.courseId || g.area;
    groups.set(k, [...(groups.get(k) ?? []), g]);
  }
  return (
    <details className="coach insights">
      <summary>
        <ChartNoAxesColumn /> Progreso y carga <ChevronRight />
      </summary>
      <div className="row">
        <b>
          <CalendarRange /> Esta semana
        </b>
        <span>
          {duration(sum(daily, (d) => d.real))} registradas ·{" "}
          {duration(sum(daily, (d) => d.plan))} previstas
        </span>
      </div>
      <div className="loadweek">
        {daily.map(({ date, real, plan }, i) => (
          <div
            key={date}
            title={
              date +
              " · " +
              duration(real) +
              " registrados · " +
              duration(plan) +
              " previstos"
            }
          >
            <small>{duration(real + plan)}</small>
            <div style={{ height: (plan * 56) / max }} />
            <div style={{ height: (real * 56) / max }} />
            <b>{days[i]}</b>
          </div>
        ))}
      </div>
      <small>Verde · registrado　 Gris · previsto</small>
      {Array.from(groups, ([k, list]) => {
        const label =
          s.courses.find((c) => c.id === k)?.name ??
          s.areas.find((a) => a.id === k)?.name;
        const total = sum(list, (g) => minutes(g, g.total)),
          left = sum(list, (g) => minutes(g, g.total - done(s, g.id)));
        const pct = Math.floor(((total - left) * 100) / total);
        const ids = new Set(list.map((g) => g.id));
        const past = logs.filter((l) => ids.has(l.g));
        const scores = past.filter((l) => l.productivity);
        const skipped = s.slots.filter(
          (x) =>
            ids.has(x.g) &&
            x.date < today() &&
            !past.some((l) => l.id === x.id),
        );
        return (
          <div key={k} className="loadgroup">
            <div className="row">
              <b>{label}</b>
              <b>{pct} %</b>
            </div>
            <progress aria-label={"Avance de " + label} max={100} value={pct} />
            <small>
              {duration(sum(past, (l) => l.m))} registradas · {duration(left)}{" "}
              restantes según estimación
            </small>
            <small>
              {past.length} registradas ·{" "}
              {slots.filter((x) => ids.has(x.g)).length} pendientes ·{" "}
              {skipped.filter((x) => s.closed.includes(x.id)).length} sin hacer
              · {skipped.filter((x) => !s.closed.includes(x.id)).length} sin
              confirmar
            </small>
            {!!scores.length && (
              <small>
                Productividad media ·{" "}
                {(sum(scores, (l) => l.productivity!) / scores.length).toFixed(
                  1,
                )}{" "}
                de {levels.length}
              </small>
            )}
          </div>
        );
      })}
    </details>
  );
}
export function Calculator({
  adjust,
  plan,
}: {
  adjust: () => void;
  plan: () => void;
}) {
  const [stats, show] = useState<{
    need: number;
    available: number;
    count: number;
    per: number;
  }>();
  return (
    <>
      <p>Prueba una semana o un periodo de exámenes sin cambiar tu agenda.</p>
      <Form
        label="Comprobar carga"
        submit={(v) => {
          const count = Number(v.count),
            n = Number(v.subjects);
          if (n > Number(v.total))
            throw Error("Indica al menos un tema por asignatura.");
          if (Number(v.hours) > 24 || Number(v.pause) > 90)
            throw Error("Revisa las horas o el margen.");
          const need =
            Math.ceil(Number(v.total) * Number(v.base) * Number(v.level)) +
            n * Number(v.review);
          show({
            count,
            need,
            available:
              Math.floor(
                (Number(v.hours) * 60 * (100 - Number(v.pause))) / 100,
              ) * count,
            per: Math.ceil(need / count),
          });
        }}
      >
        <Field label="Asignaturas" type="number" min={1} name="subjects" />
        <Field label="Temas en total" type="number" min={1} name="total" />
        <Field label="Días de estudio" type="number" min={1} name="count" />
        <label>
          Horas por día
          <input
            name="hours"
            required
            type="number"
            min=".5"
            step=".5"
            max="24"
          />
        </label>
        <label>
          Nivel educativo
          <select name="level" required defaultValue="">
            <option value="" disabled>
              Elige nivel
            </option>
            <option value=".8">ESO</option>
            <option value="1">Bachillerato o FP</option>
            <option value="1.25">Universidad</option>
            <option value="1.4">Oposición o posgrado</option>
          </select>
        </label>
        <Field
          name="base"
          label="Minutos base por tema"
          type="number"
          min={1}
          value={45}
        />
        <Field
          name="review"
          label="Repaso por asignatura (min)"
          type="number"
          value={20}
        />
        <Field
          name="pause"
          label="Margen para imprevistos (%)"
          type="number"
          value={15}
        />
      </Form>
      {stats && (
        <section className="coach" role="status">
          <h3>
            {stats.need > stats.available
              ? "Faltan " + duration(stats.need - stats.available)
              : "Margen libre · " + duration(stats.available - stats.need)}
          </h3>
          <p>
            Necesitas {duration(stats.per)} al día durante {stats.count} días.
          </p>
          <progress
            aria-label="Carga sobre capacidad"
            style={{ width: "100%" }}
            value={Math.min(stats.need, stats.available)}
            max={stats.available || 1}
          />
          <p>
            {duration(stats.need)} de estudio y repaso ·{" "}
            {duration(stats.available)} disponibles
          </p>
          <small>
            El tiempo por tema se multiplica por 0,8 en ESO, 1 en Bachillerato o
            FP, 1,25 en Universidad y 1,4 en oposición o posgrado. Ajusta las
            cifras con tus tiempos reales.
          </small>
          <div className="actions">
            <button onClick={adjust}>Ajustar horario</button>
            <button onClick={plan}>Revisar mi plan real</button>
          </div>
        </section>
      )}
      <details className="coach">
        <summary>Cómo organizar varios exámenes</summary>
        <p>
          En Mis objetivos abre el área, crea una asignatura por materia y añade
          sus exámenes. Vincula únicamente el material que entra en cada prueba.
        </p>
        <p>
          Usa Planificar por temas para un índice o Preparar examen para páginas
          y ejercicios. Evita contar el mismo trabajo en ambos.
        </p>
        <p>
          Reserva tiempo para repasar antes de la fecha. Revisa los avisos de
          trabajo sin asignar y ajusta la disponibilidad antes de confirmar.
        </p>
      </details>
    </>
  );
}
