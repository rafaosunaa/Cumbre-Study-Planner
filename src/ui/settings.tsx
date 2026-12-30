import { calendarExport } from "../data/calendar-export.ts";
import { download } from "../data/imports.ts";
import { previous } from "../data/storage.ts";
import { Backup, demo, type Commit } from "../study/forms.tsx";
import { id, type State } from "../domain/model.ts";

type SettingsProps = {
  s: State;
  commit: Commit;
  active: boolean;
  exams: State["exams"];
  slots: State["slots"];
  editArea: (area?: State["areas"][number]) => void;
  preference: string;
  changeTheme: (value: State["theme"]) => void;
  availability: () => void;
  importer: () => void;
  academy: () => void;
  notify: (value: string) => void;
};
export function Preferences({
  s,
  commit,
  active,
  exams,
  slots,
  editArea,
  preference,
  changeTheme,
  availability,
  importer,
  academy,
  notify,
}: SettingsProps) {
  return (
    <>
      <section>
        <h2>Gestionar áreas</h2>
        {s.areas.map((a) => (
          <article key={a.id}>
            <i className="area-dot" style={{ background: a.color }} />
            <b className="grow">{a.name}</b>
            {a.status}
            <button onClick={() => editArea(a)}>Editar</button>
          </article>
        ))}
        <button onClick={() => editArea()}>+ Nueva área</button>
      </section>
      <section>
        <h2>Preferencias</h2>
        <label className="show-trail">
          <input
            type="checkbox"
            key={String(!!s.hideTrail)}
            defaultChecked={!s.hideTrail}
            onChange={async (e) => {
              const input = e.currentTarget;
              input.disabled = true;
              const saved = await commit(
                { ...s, hideTrail: !input.checked },
                "Preferencias guardadas",
              );
              if (saved === false) input.checked = !s.hideTrail;
              input.disabled = false;
            }}
          />{" "}
          Mostrar mi travesía, niveles y racha
        </label>
        <div className="actions">
          <button onClick={availability}>Mi horario</button>
          <label>
            Tema
            <select
              aria-label="Tema"
              value={preference}
              onChange={(e) => changeTheme(e.target.value as State["theme"])}
            >
              <option>Sistema</option>
              <option>Claro</option>
              <option>Oscuro</option>
            </select>
          </label>
          <label>
            Meta semanal
            <select
              value={s.target}
              onChange={(e) => commit({ ...s, target: +e.target.value })}
            >
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <option key={n} value={n}>
                  {n} días
                </option>
              ))}
            </select>
          </label>
          <button onClick={importer}>Importar</button>
          <button onClick={academy}>Calendario de academia</button>
          {!s.areas.some((a) => a.name === "Demo · Ciencias") && (
            <button
              onClick={() => {
                const next = demo(s);
                for (const g of next.goals.slice(s.goals.length))
                  next.slots = [
                    ...next.slots,
                    {
                      id: id(),
                      date: g.fixed,
                      q: g.total,
                      m: 60,
                      h: g.hour,
                      lock: true,
                      g: g.id,
                    },
                  ];
                commit(next);
              }}
            >
              Añadir demo ficticia
            </button>
          )}
        </div>
      </section>
      <section>
        <h2>Datos locales</h2>
        <p>
          Guarda una copia antes de borrar los datos del navegador o cambiar de
          dispositivo.
        </p>
        <Backup s={s} commit={commit} />
        <button
          onClick={async () => {
            const before = await previous().catch(() => null);
            if (before === null)
              return notify("No se pudo leer la copia anterior.");
            if (before) download("copia-anterior.json", JSON.stringify(before));
            else notify("No hay datos anteriores a esta versión.");
          }}
        >
          {active
            ? "Descargar copia del último conflicto"
            : "Descargar copia previa a la actualización"}
        </button>
        <p>
          Importa el archivo ICS en tu calendario y activa allí los avisos.
          Vuelve a exportar tras cada cambio.
        </p>
        <button
          onClick={() =>
            download("agenda.ics", calendarExport(s, exams, slots))
          }
        >
          Exportar agenda ICS
        </button>
      </section>
      <section aria-label="Versión de Cumbre">
        <h2>Cumbre · Study Planner</h2>
        <p>
          Versión <strong>{import.meta.env.CUMBRE_VERSION}</strong> · En pruebas
        </p>
        <a
          href={
            "https://github.com/rafaosunaa/Cumbre-Study-Planner/releases/tag/v" +
            import.meta.env.CUMBRE_VERSION
          }
          target="_blank"
          rel="noreferrer"
        >
          Novedades de esta versión
        </a>
      </section>
    </>
  );
}
