import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowRightLeft,
  ChevronRight,
  Cloud,
  ExternalLink,
  Folder,
  FolderPlus,
  RefreshCw,
  Search,
  Upload,
  Settings2,
} from "lucide-react";
import { categories, MaterialForm, FileLink } from "./courses.tsx";
import type { State, Material, Course } from "../domain/model.ts";
import type { Commit } from "../study/forms.tsx";
import { ask, warn } from "../ui/messages.ts";
import { encode } from "../data/imports.ts";
import { countPages } from "./reader.tsx";
import type { useAccount } from "../sync/account.tsx";
import {
  changes,
  folderDifferences,
  destination,
  normalize,
  place,
  relocate,
  type Inventory,
  type Entry,
} from "./libraryModel.ts";
import { SyncIssue, type Links } from "../data/transfer.ts";

type Category = Material["category"];
type Base = { s: State; commit: Commit };
type Props = Base & {
  open: (title: string, node: ReactNode) => void;
  account: ReturnType<typeof useAccount>;
  settings: () => void;
  create: () => void;
  enter: (c: Course) => void;
};
const bytes = (value: number) =>
  new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 }).format(
    value / (value >= 1e9 ? 1e9 : 1e6),
  ) + (value >= 1e9 ? " GB" : " MB");
function subjects(s: State) {
  return s.courses.filter((c) =>
    s.areas.some((a) => a.id === c.area && a.status !== "Papelera"),
  );
}
function CourseSelect({
  s,
  value,
  onChange,
}: {
  s: State;
  value: string;
  onChange: (k: string) => void;
}) {
  return (
    <label>
      Asignatura de destino
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Elige una asignatura</option>
        {subjects(s).map((c) => (
          <option key={c.id} value={c.id}>
            {place(s, c.id).join(" / ")}
          </option>
        ))}
      </select>
    </label>
  );
}
function Add({
  s,
  commit,
  course,
  files,
  category,
}: { course: string; files: File[]; category?: Category } & Base) {
  const [to, set] = useState(course);
  const c = subjects(s).find((x) => x.id === to);
  return (
    <>
      <CourseSelect s={s} value={to} onChange={set} />
      {!c && !!files.length && <p>{files.length} archivos preparados</p>}
      {c && (
        <MaterialForm
          key={to}
          s={s}
          commit={commit}
          c={c}
          incoming={files}
          initialCategory={category}
        />
      )}
    </>
  );
}
function Move({
  s,
  commit,
  m,
  remote,
}: { m: Material; remote?: { entry: Entry; file?: File } } & Base) {
  const row = remote?.entry;
  const [to, set] = useState(
    row ? (destination(s, row)?.id ?? m.course) : m.course,
  );
  const [category, choose] = useState(
    categories.find((k) => k === row?.path[2]) ?? m.category,
  );
  const [busy, wait] = useState(false);
  const linked = s.exams
    .filter((x) => x.materials.includes(m.id))
    .map((e) => e.name);
  const goals = s.goals.filter((x) => x.materialId === m.id).length;
  const unlink = to !== m.course && (linked.length > 0 || goals > 0);
  return (
    <div className="library-move">
      <b>{m.name}</b>
      {row && (
        <p>
          En Drive · {[...row.path, row.name].join(" / ")}
          {remote?.file ? " · Se sustituirá el contenido local." : ""}
        </p>
      )}
      <CourseSelect s={s} value={to} onChange={set} />
      <label>
        Tipo de material
        <select
          value={category}
          onChange={(e) => choose(e.target.value as Category)}
        >
          {categories.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </label>
      {unlink && (
        <p className="warning">
          Se desvinculará de {goals} objetivos y {linked.length} exámenes
          {linked.length ? " (" + linked.join(", ") + ")" : ""}. Conservarás los
          objetivos, las sesiones y el progreso.
        </p>
      )}
      <button
        className="primary"
        disabled={
          !to || busy || (!row && to === m.course && category === m.category)
        }
        onClick={async () => {
          wait(true);
          try {
            if (
              unlink &&
              !(await ask(
                "¿Mover el recurso y retirar los vínculos anteriores?",
              ))
            )
              return;
            const file = remote?.file;
            const updated = row
              ? {
                  ...m,
                  filename: row.name,
                  name: m.filename === m.name ? row.name : m.name,
                }
              : m;
            if (file) {
              updated.data = await encode(file);
              updated.pages = /\.pdf$/i.test(file.name)
                ? await countPages(file)
                : undefined;
            }
            await commit(
              relocate(
                s,
                m,
                to,
                category,
                row
                  ? {
                      name: updated.name,
                      filename: updated.filename,
                      data: updated.data,
                      pages: updated.pages,
                    }
                  : {},
              ),
              row ? "Cambios de Drive aplicados" : "Material movido",
            );
          } catch (e) {
            warn(
              e instanceof Error ? e.message : "No se pudo mover el recurso.",
            );
          } finally {
            wait(false);
          }
        }}
      >
        {row ? "Aplicar cambios" : "Mover material"}
      </button>
    </div>
  );
}
export function Library({
  s,
  commit,
  open,
  account,
  settings,
  create,
  enter,
}: Props) {
  const [area, selectArea] = useState("");
  const [course, selectCourse] = useState("");
  const [category, choose] = useState<Category>();
  const [q, query] = useState("");
  const [drag, over] = useState(false);
  const [inventory, show] = useState<Inventory>();
  const [quota, space] = useState<{ usage: string; limit?: string }>();
  const [refs, remember] = useState<Links>({});
  const [error, report] = useState("");
  const [working, task] = useState("");
  const [folderUrl, url] = useState("");
  const lock = useRef(false);
  const { cloud, connected } = account;
  const courses = subjects(s);
  const active = courses.find((c) => c.id === course);
  const areaName = s.areas.find((a) => a.id === area)?.name;
  function browse(a = "", c = "", k?: Category) {
    selectArea(a);
    selectCourse(c);
    choose(k);
    query("");
    url("");
  }
  const items = s.materials.filter((m) =>
    courses.some((c) => c.id === m.course),
  );
  const term = normalize(q);
  const visible = items.filter((m) =>
    term
      ? normalize(
          [
            m.name,
            m.filename,
            m.text,
            m.category,
            ...place(s, m.course),
            ...s.exams
              .filter((e) => e.materials.includes(m.id))
              .map((e) => e.name),
          ].join(" "),
        ).includes(term)
      : (!area || courses.some((c) => c.id === m.course && c.area === area)) &&
        (!course || course === m.course) &&
        (!category || m.category === category),
  );
  const attachments = s.goals.filter(
    (g) =>
      g.file &&
      (term
        ? normalize(
            [g.name, g.filename, ...place(s, g.courseId ?? "")].join(" "),
          ).includes(term)
        : (!area || area === g.area) &&
          (!course || g.courseId === course) &&
          !category),
  );
  function add(files: File[] = [], to = course, kind = category) {
    if (!courses.length) {
      create();
      return;
    }
    open(
      "Añadir material",
      <Add
        s={s}
        commit={commit}
        files={files}
        course={to || (courses.length === 1 ? courses[0]!.id : "")}
        category={kind}
      />,
    );
  }
  async function run(label: string, fn: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    task(label);
    report("");
    try {
      await fn();
    } catch (e) {
      report(
        e instanceof SyncIssue
          ? e.message
          : "No se ha podido completar la operación. Revisa la conexión y los permisos de Google.",
      );
    } finally {
      lock.current = false;
      task("");
    }
  }
  async function refresh() {
    if (!cloud || !connected) return;
    await run("Consultando Drive…", async () => {
      const [tree, usage, links] = await Promise.all([
        cloud.drive.catalog(),
        cloud.drive.quota(),
        cloud.links(),
      ]);
      show(tree);
      space(usage);
      remember(links);
    });
  }
  useEffect(() => {
    if (!connected) return;
    void refresh();
    const focus = () => {
      if (!document.querySelector("dialog[open]")) void refresh();
    };
    window.addEventListener("focus", focus);
    return () => window.removeEventListener("focus", focus);
  }, [connected, account.status === "Sincronizado"]);
  const renamed = inventory ? folderDifferences(s, inventory) : [];
  const pending = inventory ? changes(s, inventory, refs) : [];
  async function review(row: Entry, m: Material | undefined, changed: boolean) {
    if (!cloud) return;
    await run("Abriendo documento…", async () => {
      const file = changed ? await cloud.drive.download(row.id) : undefined;
      if (m)
        open(
          "Revisar cambios",
          <Move s={s} commit={commit} m={m} remote={{ entry: row, file }} />,
        );
      else if (file)
        add(
          [file],
          destination(s, row)?.id ?? course,
          categories.find((k) => k === row.path[2]),
        );
    });
  }
  const any = !!working || account.busy;
  const folders = area
    ? courses.filter((c) => c.area === area)
    : s.areas.filter((a) => a.status !== "Papelera");
  const missing = inventory
    ? Object.entries(refs).filter(
        ([key, ref]) =>
          (items.some((m) => "m-" + m.id === key) ||
            s.goals.some((g) => "g-" + g.id === key && g.file)) &&
          !inventory.entries.some((e) => e.id === ref.id),
      )
    : [];
  return (
    <div
      className="library"
      onDragOver={(e) => {
        e.preventDefault();
        over(true);
      }}
      onDragLeave={(e) => {
        if (
          !(e.relatedTarget instanceof Node) ||
          !e.currentTarget.contains(e.relatedTarget)
        )
          over(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        over(false);
        if (e.dataTransfer.files.length) add(Array.from(e.dataTransfer.files));
      }}
    >
      <section className="shelf-top">
        <div className="row">
          <label className="lib-filter">
            <Search />
            <input
              type="search"
              aria-label="Buscar en la biblioteca"
              placeholder="Buscar por nombre, asignatura o examen"
              value={q}
              onChange={(e) => query(e.target.value)}
            />
          </label>
          <button onClick={create}>
            <FolderPlus />
            Nueva asignatura
          </button>
          <button
            className="primary"
            disabled={!courses.length}
            onClick={() => add()}
          >
            <Upload />
            Añadir material
          </button>
        </div>
        <div className="lib-drive">
          <Cloud />
          <strong>
            {account.active ? account.status : "Biblioteca local"}
          </strong>
          {!cloud ? (
            <button onClick={settings}>Configurar cuenta</button>
          ) : (
            <>
              {!connected ? (
                <button disabled={any} onClick={account.connect}>
                  Conectar Google Drive
                </button>
              ) : (
                <>
                  <button
                    disabled={any || !courses.length}
                    onClick={() =>
                      run("Seleccionando archivos…", async () => {
                        const ids = await cloud.pickFiles();
                        const files: File[] = [];
                        for (const id of ids)
                          files.push(await cloud.drive.download(id));
                        if (files.length) add(files);
                      })
                    }
                  >
                    Importar desde Drive
                  </button>
                  <button disabled={any} onClick={refresh}>
                    <RefreshCw />
                    Revisar Drive
                  </button>
                  {inventory && (
                    <a
                      href={
                        "https://drive.google.com/drive/folders/" +
                        inventory.root
                      }
                      target="_blank"
                      rel="noreferrer"
                    >
                      Abrir Cumbre <ExternalLink />
                    </a>
                  )}
                </>
              )}
              <button onClick={settings} aria-label="Ajustes de sincronización">
                <Settings2 />
              </button>
            </>
          )}
        </div>
        {connected && quota && (
          <div className="drive-space">
            {quota.limit && (
              <progress value={Number(quota.usage)} max={Number(quota.limit)} />
            )}
            <small>
              Cuenta de Google · {bytes(Number(quota.usage))} usados
              {quota.limit
                ? " de " +
                  bytes(Number(quota.limit)) +
                  " · " +
                  bytes(
                    Math.max(0, Number(quota.limit) - Number(quota.usage)),
                  ) +
                  " libres"
                : ""}
            </small>
          </div>
        )}
        {connected && (
          <small>
            Elige en el selector los archivos que añadiste fuera de Cumbre. Se
            importan como copias. Solo se revisan archivos autorizados.
          </small>
        )}
        {(working || error || account.notice) && (
          <p aria-live="polite">{working || error || account.notice}</p>
        )}
      </section>
      {connected && inventory && (
        <details
          className="drive-review"
          open={pending.length + renamed.length > 0 || missing.length > 0}
        >
          <summary>
            Drive · {pending.length + renamed.length} para revisar ·{" "}
            {missing.length} fuera de la carpeta o sin acceso
          </summary>
          {renamed.map(({ row, area, item }) => (
            <div className="row" key={row.id}>
              <span>
                {item.name} → {row.name}
              </span>
              <button
                disabled={any}
                onClick={async () => {
                  const name = row.name.trim();
                  const exists = area
                    ? s.areas.some(
                        (x) =>
                          x.id !== item.id &&
                          normalize(x.name) === normalize(name),
                      )
                    : s.courses.some(
                        (x) =>
                          x.id !== item.id &&
                          x.area ===
                            s.courses.find((c) => c.id === item.id)?.area &&
                          normalize(x.name) === normalize(name),
                      );
                  if (exists)
                    return report("Ya existe una carpeta con ese nombre.");
                  if (
                    await ask(
                      "¿Usar el nombre de Drive en Cumbre? Se conservarán el material y sus vínculos.",
                    )
                  ) {
                    await commit(
                      area
                        ? {
                            ...s,
                            areas: s.areas.map((x) =>
                              x.id === item.id ? { ...x, name } : x,
                            ),
                          }
                        : {
                            ...s,
                            courses: s.courses.map((x) =>
                              x.id === item.id ? { ...x, name } : x,
                            ),
                          },
                      "Nombre actualizado",
                    );
                  }
                }}
              >
                Usar nombre de Drive
              </button>
            </div>
          ))}
          {pending.map(({ row, m, changed }) => (
            <div className="row" key={row.id}>
              <span>{[...row.path, row.name].join(" / ")}</span>
              <button disabled={any} onClick={() => review(row, m, changed)}>
                {m ? "Revisar cambios" : "Importar"}
              </button>
            </div>
          ))}
          {missing.map(([key]) => (
            <p key={key}>
              {items.find((m) => "m-" + m.id === key)?.name ??
                s.goals.find((g) => "g-" + g.id === key)?.name}{" "}
              · Se conserva la copia local. Comprueba los permisos y la
              papelera.
            </p>
          ))}
        </details>
      )}
      <div className="lib-path">
        <button onClick={() => browse()}>Todas las áreas</button>
        {term ? (
          <>
            <ChevronRight />
            <b>Resultados globales</b>
          </>
        ) : (
          <>
            {areaName && (
              <>
                <ChevronRight />
                <button onClick={() => browse(area)}>{areaName}</button>
              </>
            )}
            {active && (
              <>
                <ChevronRight />
                <button onClick={() => browse(area, course)}>
                  {active.name}
                </button>
                <button onClick={() => enter(active)}>
                  Ir a la asignatura
                </button>
              </>
            )}
            {cloud &&
              connected &&
              area &&
              (folderUrl ? (
                <a href={folderUrl} target="_blank" rel="noreferrer">
                  Abrir carpeta <ExternalLink />
                </a>
              ) : (
                <button
                  disabled={any}
                  onClick={() =>
                    run("Buscando carpeta…", async () => {
                      const path = active
                        ? [areaName!, active.name]
                        : [areaName!];
                      if (category) path.push(category);
                      const id = await cloud.drive.folder(
                        path,
                        active ? ["a-" + area, "c-" + course] : ["a-" + area],
                      );
                      url("https://drive.google.com/drive/folders/" + id);
                    })
                  }
                >
                  Localizar carpeta en Drive
                </button>
              ))}
          </>
        )}
      </div>
      {!term && !active && (
        <div className="lib-folders">
          {folders.map((f) => {
            const count = items.filter((m) =>
              area
                ? m.course === f.id
                : courses.find((c) => c.id === m.course)?.area === f.id,
            ).length;
            return (
              <button
                key={f.id}
                onClick={() => (area ? browse(area, f.id) : browse(f.id))}
              >
                <Folder />
                <span>
                  {f.name}
                  <small>
                    {count} {count === 1 ? "recurso" : "recursos"}
                  </small>
                </span>
                <ChevronRight />
              </button>
            );
          })}
        </div>
      )}
      {!term && active && (
        <div className="lib-types">
          {[undefined, ...categories].map((k) => (
            <button
              key={k ?? "all"}
              aria-pressed={category === k}
              onClick={() => browse(area, course, k)}
            >
              {k ?? "Todo"}
            </button>
          ))}
        </div>
      )}
      {!!courses.length && (
        <button
          className={"lib-drop" + (drag ? " over" : "")}
          onClick={() => add()}
        >
          <Upload />
          Arrastra archivos aquí o pulsa para añadirlos · 20 MB por archivo
        </button>
      )}
      <section className="lib-list">
        <h2>
          {visible.length + attachments.length}{" "}
          {visible.length + attachments.length === 1 ? "recurso" : "recursos"}
        </h2>
        {!visible.length && !attachments.length && (
          <p>
            {term
              ? "No hay coincidencias. Prueba con otra búsqueda."
              : courses.length
                ? "Añade apuntes, enlaces o archivos para empezar."
                : "Crea una asignatura para organizar tus materiales."}
          </p>
        )}
        {visible.map((m) => {
          const c = courses.find((x) => x.id === m.course)!;
          const exams = s.exams.filter((e) => e.materials.includes(m.id));
          return (
            <article key={m.id}>
              <div className="lib-file">
                <FileLink m={m} />
                {connected && refs["m-" + m.id] && (
                  <a
                    href={
                      "https://drive.google.com/open?id=" +
                      encodeURIComponent(refs["m-" + m.id]!.id)
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    Ver en Drive <ExternalLink />
                  </a>
                )}
                <small>
                  {[...place(s, m.course), m.category].join(" / ")}
                  {m.pages ? " · " + m.pages + " págs." : ""}
                </small>
                {exams.length > 0 && (
                  <small>
                    Exámenes · {exams.map((e) => e.name).join(", ")}
                  </small>
                )}
              </div>
              <div className="actions">
                <button
                  onClick={() =>
                    open(
                      "Editar material",
                      <MaterialForm s={s} c={c} edit={m} commit={commit} />,
                    )
                  }
                >
                  Editar y vincular
                </button>
                <button
                  onClick={() =>
                    open("Mover material", <Move m={m} s={s} commit={commit} />)
                  }
                >
                  <ArrowRightLeft />
                  Mover
                </button>
              </div>
            </article>
          );
        })}
        {attachments.map((g) => (
          <article key={g.id}>
            <div className="lib-file">
              <FileLink
                m={{
                  id: g.id,
                  name: g.filename || g.name,
                  filename: g.filename,
                  data: g.file,
                  course: g.courseId || "",
                  category: "Otro",
                }}
              />
              <small>Adjunto del objetivo · {g.name}</small>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
