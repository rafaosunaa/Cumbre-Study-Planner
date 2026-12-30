import { useEffect, useRef, useState } from "react";
import type { State } from "../domain/model.ts";
import { SyncIssue } from "../data/transfer.ts";
import "./account.css";
import { download } from "../data/imports.ts";
import { ask } from "../ui/messages.ts";
import { Cloud, CloudOff } from "lucide-react";
import { profileInfo } from "../data/storage.ts";
import type { Choice } from "./cloud.ts";
type CloudApi = typeof import("./cloud.ts");
const enabled = !!(
  import.meta.env.VITE_FIREBASE_PROJECT_ID &&
  import.meta.env.VITE_FIREBASE_APP_ID &&
  import.meta.env.VITE_FIREBASE_API_KEY
);
let api: CloudApi | undefined;
let active = false;
let unavailable = false;
export async function startupAccount(guest: State) {
  // Only an explicit guest preference may bypass account restoration.
  try {
    if (
      enabled &&
      localStorage.getItem("cumbre:guest") === "yes" &&
      location.hash !== "#acceso"
    )
      return guest;
  } catch {
    /* Restore the account normally when preferences are unavailable. */
  }
  if (enabled)
    try {
      api = await import("./cloud.ts");
      const state = await api.resume();
      if (state) {
        active = true;
        return state;
      }
    } catch {
      unavailable = true;
    }
  return guest;
}
const local = "Solo en este navegador";
export function useAccount(
  s: State,
  idle: boolean,
  receive: (next: State) => void,
) {
  const [status, setStatus] = useState(active ? "Comprobando la nube…" : local);
  const [busy, working] = useState(false);
  const [notice, describe] = useState("");
  const [stamp, dated] = useState(0);
  const [tick, retry] = useState(0);
  const running = useRef(false);
  const pendingNotice = useRef(false);
  const allowUpdate = useRef(false);
  allowUpdate.current = idle;
  const latest = useRef(s);
  latest.current = s;
  const [cloud, setCloud] = useState(api);
  useEffect(() => {
    if (!enabled || api || unavailable) return;
    let cancelled = false;
    void import("./cloud.ts")
      .then(async (module) => {
        await module.ready();
        if (cancelled) return;
        if (module.user()) {
          try {
            localStorage.removeItem("cumbre:guest");
          } catch {
            return;
          }
          location.reload();
          return;
        }
        api = module;
        setCloud(module);
      })
      .catch(() => {
        if (!cancelled) {
          unavailable = true;
          describe("No se pudo abrir la cuenta. Puedes seguir como invitado.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);
  const person = cloud?.user();
  const online = () => navigator.onLine;
  async function run(task: () => Promise<unknown>, sync = false) {
    if (running.current) {
      if (sync) pendingNotice.current = true;
      return;
    }
    running.current = true;
    working(true);
    describe("");
    if (sync) setStatus("Sincronizando…");
    try {
      await task();
    } catch (e) {
      const message =
        e instanceof SyncIssue
          ? e.message
          : !online()
            ? "Sin conexión. Los cambios siguen en este equipo."
            : "No se pudo completar la operación. Revisa la conexión, los permisos y las ventanas emergentes.";
      describe(message);
      if (sync) setStatus("Pendiente de sincronizar");
    } finally {
      running.current = false;
      working(false);
      if (latest.current.rev !== s.rev || pendingNotice.current) {
        pendingNotice.current = false;
        retry((x) => x + 1);
      }
    }
  }
  function update(choice?: Choice) {
    if (!active || !cloud) return;
    if (!online()) {
      setStatus("Sin conexión · guardado local");
      return;
    }
    void run(async () => {
      const { next } = await cloud.exchange(
        s,
        choice,
        () =>
          allowUpdate.current &&
          !document.querySelector(
            "dialog[open],input:focus,textarea:focus,select:focus",
          ),
      );
      if (next) receive(next);
      dated(Date.now());
      setStatus("Sincronizado");
    }, true);
  }
  useEffect(() => {
    if (!active || !cloud || !person) return;
    const focus = () => retry((x) => x + 1);
    const off = () => setStatus("Sin conexión · guardado local");
    const stop = cloud.watch(
      async (v) => {
        try {
          const here = await profileInfo(person.uid);
          if (here && here.mark.base !== v) {
            if (running.current) pendingNotice.current = true;
            else focus();
          }
        } catch {
          setStatus("No se pudo leer el perfil local.");
        }
      },
      () => setStatus("Revisar conexión"),
    );
    window.addEventListener("online", focus);
    window.addEventListener("offline", off);
    return () => {
      stop();
      window.removeEventListener("online", focus);
      window.removeEventListener("offline", off);
    };
  }, [cloud, person]);
  useEffect(() => {
    if (!active) return;
    setStatus(
      online() ? "Cambios pendientes" : "Sin conexión · guardado local",
    );
    const timer = setTimeout(() => update(), 900);
    return () => clearTimeout(timer);
  }, [s.rev, tick]);
  const [backupMessage, reportBackup] = useState("");
  const [auto, enable] = useState(() => {
    try {
      return active && !!cloud?.automatic();
    } catch {
      return false;
    }
  });
  const connected = active && !!cloud?.connected();
  useEffect(() => {
    if (!auto || !connected || status !== "Sincronizado" || !cloud) return;
    let pending = false;
    const tick = async () => {
      if (pending) return;
      pending = true;
      try {
        await cloud.daily(s);
        reportBackup("");
      } catch {
        reportBackup(
          "Copia pendiente. Comprueba Drive y el espacio disponible.",
        );
      } finally {
        pending = false;
      }
    };
    void tick();
    const timer = setInterval(tick, 60000);
    return () => clearInterval(timer);
  }, [auto, connected, status, s, cloud]);
  const [remember, setRemember] = useState(false);
  const loginForm =
    enabled && !unavailable && !person ? (
      <div className="login-form">
        <p>
          Usa tu cuenta de Google para entrar en Cumbre o crear una cuenta. Tu
          agenda de invitado se conserva en este navegador.
        </p>
        <label>
          <input
            type="checkbox"
            checked={remember}
            disabled={busy}
            onChange={(event) => setRemember(event.target.checked)}
          />
          Mantener la sesión iniciada
        </label>
        <small>
          {remember
            ? "Solo en un dispositivo de confianza. Volverás a entrar con esta cuenta hasta que cierres sesión."
            : "La sesión terminará al cerrar esta pestaña."}
        </small>
        <button
          className="primary"
          disabled={busy || !cloud}
          onClick={() =>
            cloud &&
            run(async () => {
              await cloud.login(remember, s.rev > 0);
            })
          }
        >
          {!busy && (
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M22.4 12.2c0-.8-.1-1.6-.2-2.2H12v4.2h5.8a5.6 5.6 0 0 1-5.8 4.3 6.5 6.5 0 1 1 0-13c1.7 0 3.2.6 4.4 1.7l3.2-3.1A10.8 10.8 0 0 0 12 1a11 11 0 1 0 0 22c6.4 0 10.4-4.5 10.4-10.8Z" />
            </svg>
          )}
          {busy
            ? "Abriendo tu cuenta…"
            : cloud
              ? "Continuar con Google"
              : "Preparando el acceso…"}
        </button>
      </div>
    ) : null;
  const logout = person && cloud && (
    <>
      <button
        disabled={busy}
        onClick={() =>
          run(async () => {
            if (
              await ask(
                "¿Cerrar sesión y volver a la página de acceso? Los cambios pendientes se conservan en este navegador hasta que vuelvas a entrar.",
              )
            )
              await cloud.logout();
          })
        }
      >
        Cerrar sesión
      </button>
      {active && (
        <button
          disabled={busy}
          onClick={() =>
            run(async () => {
              if (
                await ask(
                  "¿Cerrar sesión y borrar de este navegador la agenda de tu cuenta, sus adjuntos y la copia del último conflicto? Tu agenda en la nube y la de invitado se conservan.",
                )
              )
                await cloud.logout(true);
            })
          }
        >
          Cerrar sesión y borrar copia local
        </button>
      )}
    </>
  );
  const agendaChoices = person && !active && cloud && !unavailable && (
    <div className="actions">
      <button
        className="primary"
        disabled={busy}
        onClick={() => run(() => cloud.join())}
      >
        Abrir cuenta o empezar de cero
      </button>
      <button
        disabled={busy}
        onClick={() =>
          run(async () => {
            if (
              await ask(
                "¿Copiar esta agenda a tu cuenta? Incluye apuntes, historial, personaje y archivos. La copia de invitado se conserva.",
              )
            )
              await cloud.join(s);
          })
        }
      >
        Copiar mi agenda de invitado
      </button>
    </div>
  );
  const controls = (
    <section className="account">
      <div className="row">
        <h2 tabIndex={-1}>Cuenta y sincronización</h2>
        {active ? <Cloud aria-hidden /> : <CloudOff aria-hidden />}
      </div>
      <strong>
        {active ? person?.displayName || person?.email : "Modo invitado"}
      </strong>
      <p className="sync-state" aria-live="polite">
        {status}
        {stamp && status === "Sincronizado"
          ? " · " + new Date(stamp).toLocaleTimeString("es-ES")
          : ""}
      </p>
      <div className="account-summary">
        <span>
          <b>{s.explorer?.name || "Explorador"}</b>Personaje
        </span>
        <span>
          <b>{s.log.length}</b>Registros
        </span>
        <span>
          <b>{s.materials.length}</b>Recursos
        </span>
      </div>
      {!active && !loginForm && (
        <p>
          Tu agenda de invitado se conserva en este navegador. Exporta una copia
          antes de cambiar de equipo.
        </p>
      )}
      {!enabled ? (
        <p>
          La sincronización con Google aún no está habilitada en esta versión.
          Puedes guardar una copia privada y restaurarla en otro dispositivo.
          <button
            className="primary backup-now"
            onClick={() =>
              download(
                "Cumbre-" +
                  new Date().toLocaleDateString("sv-SE", {
                    timeZone: "Europe/Madrid",
                  }) +
                  ".json",
                JSON.stringify(s),
              )
            }
          >
            Descargar mi agenda
          </button>
        </p>
      ) : unavailable ? (
        <p>No se pudo abrir la cuenta. Recarga para volver a intentarlo.</p>
      ) : !cloud ? (
        <p>Preparando el acceso a Google…</p>
      ) : (
        <>
          {!person ? (
            loginForm
          ) : (
            <>
              <p>{person.email}</p>
              {!active ? (
                <>
                  <p>
                    La agenda de la cuenta se guarda en Firebase y en este
                    navegador. Conecta Drive para transferir los adjuntos. Usa
                    solo dispositivos de confianza.
                  </p>
                  {agendaChoices}
                </>
              ) : (
                <>
                  <p>
                    Tu progreso se envía al guardar. Si hay una versión más
                    reciente, actualiza la agenda antes de editar. El último
                    respaldo de un conflicto está en Datos locales.
                  </p>
                  <div className="actions">
                    {notice === cloud.collision ? (
                      <>
                        <button disabled={busy} onClick={() => update("local")}>
                          Conservar este equipo
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => update("remote")}
                        >
                          Conservar la nube
                        </button>
                      </>
                    ) : (
                      <button
                        className="primary"
                        disabled={busy}
                        onClick={() => update("refresh")}
                      >
                        Actualizar desde la nube
                      </button>
                    )}
                  </div>
                </>
              )}
              <h3>Google Drive</h3>
              {active && (
                <>
                  <label>
                    <input
                      type="checkbox"
                      checked={auto}
                      onChange={(e) => {
                        try {
                          enable(cloud.automatic(e.target.checked));
                        } catch {
                          describe("No se pudo guardar la preferencia.");
                        }
                      }}
                    />
                    Copia diaria en este dispositivo
                  </label>
                  <small>
                    Se guarda una copia JSON completa al día con Cumbre abierta,
                    la agenda sincronizada y Drive conectado. Se reutilizan
                    siete archivos automáticos, uno por día de la semana. Las
                    copias manuales y anteriores se conservan.
                  </small>
                  {backupMessage && <p>{backupMessage}</p>}
                </>
              )}
              <p>
                Los documentos se organizan en tu carpeta Cumbre. El permiso
                permite acceder a los archivos que creas o compartes con la
                aplicación. Puede ser necesario renovarlo.
              </p>
              <div className="actions">
                <button
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      await cloud.authorize();
                      if (active) retry((x) => x + 1);
                      else
                        describe(
                          "Drive conectado. Ya puedes abrir o copiar tu agenda.",
                        );
                    })
                  }
                >
                  {cloud.connected()
                    ? "Renovar permiso de Drive"
                    : "Conectar Google Drive"}
                </button>
                {active && cloud.connected() && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        await cloud.backup(s);
                        describe(
                          "Copia JSON guardada en Cumbre / Copias de seguridad.",
                        );
                      })
                    }
                  >
                    Guardar copia en Drive
                  </button>
                )}
                {logout}
              </div>
            </>
          )}
        </>
      )}
      {notice && <p role="alert">{notice}</p>}
    </section>
  );
  return {
    controls,
    agendaChoices,
    logout,
    loginForm,
    identity: person?.email || person?.displayName || undefined,
    shortcut: active
      ? person?.displayName || person?.email || "Mi cuenta"
      : person
        ? "Abrir mi agenda"
        : enabled
          ? "Iniciar sesión"
          : "Cuenta",
    status,
    active,
    cloud: active ? cloud : undefined,
    connected,
    busy,
    notice,
    connect: () =>
      run(async () => {
        await cloud!.authorize();
        retry((x) => x + 1);
      }),
  };
}
