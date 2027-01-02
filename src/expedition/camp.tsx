import { Ivy } from "./valley.tsx";
import { Relic } from "./world.tsx";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  LockKeyhole,
  Flag,
  Trophy,
  ChevronLeft,
  ChevronRight,
  Undo2,
} from "lucide-react";
import { today, type Explorer, type State } from "../domain/model.ts";
import { span, summit, landmarks } from "./routes.ts";
import { trail } from "./trail.ts";
import {
  starter,
  shop,
  wallet,
  equip,
  locationAt,
  mountains,
} from "./expedition.ts";
import { Avatar, Coin, Pet } from "./sprite.tsx";
import { Landscape, thumbnail, useAscent } from "./landscape.tsx";
import type { Commit } from "../study/forms.tsx";
type Props = { s: State; commit: Commit };
export const sections = [
  "Personaje",
  "Mapa",
  "Inventario",
  "Misiones",
  "Logros",
] as const;
export type Panel = (typeof sections)[number];
export function CampMenu({
  show,
  newPlayer,
}: {
  show: (v: Panel) => void;
  newPlayer: boolean;
}) {
  return (
    <div className="camp-menu">
      {sections.map((key, i) => {
        return (
          <button key={key} onClick={() => show(key)}>
            <Relic index={i + 6} />
            {key === "Personaje" && newPlayer ? (
              <span>
                <span className="create-verb">Crear </span>
                <span className="character-label">personaje</span>
              </span>
            ) : (
              key
            )}
          </button>
        );
      })}
    </div>
  );
}
export function Adventure({ s, show }: { s: State; show: (v: Panel) => void }) {
  const day = today();
  const h = s.explorer ?? starter,
    t = useMemo(() => trail(s, day), [s, day]),
    way = locationAt(t.xp);
  const [slide, setSlide] = useState<{
    route: number;
    origin: number;
  }>();
  const drag = useRef<{ id: number; x: number; y: number } | undefined>(
    undefined,
  );
  const swiped = useRef(false);
  const route = slide?.origin === way.route ? slide.route : way.route;
  const last = mountains.length - 1;
  const frame = useAscent(t.xp),
    live = locationAt(frame);
  const previous = useRef(t.xp);
  const [before, remember] = useState(t.xp);
  useEffect(() => {
    remember(t.xp - previous.current > span ? t.xp : previous.current);
    previous.current = t.xp;
    const end = window.setTimeout(() => remember(t.xp), 4300);
    return () => window.clearTimeout(end);
  }, [t.xp]);
  const prior = locationAt(before);
  const nextStop = landmarks[live.route]?.[live.index + 1];
  const distanceToStop = 100 - (live.altitude % 100);
  const here = route === way.route;
  const locked = route > way.route;
  const name = mountains[route];
  const status = here
    ? (way.done ? "Cima" : (landmarks[route] ?? [])[way.index]) +
      " · " +
      way.altitude +
      " m"
    : locked
      ? "Bloqueado · Faltan " +
        (route * span - t.xp) +
        " XP de " +
        route * span +
        " XP"
      : "Superado · " + (route + 1) * span + " m";
  function visit(next: number) {
    if (next < 0 || next > last || next === route) return;
    remember(t.xp);
    setSlide({
      route: next,
      origin: way.route,
    });
  }
  return (
    <div className="camp">
      <div
        className="atlas"

        data-route={route}
        data-high={here && live.y < 60}
        role="region"
        aria-label="Mapas de la travesía"
        aria-roledescription="carrusel"
        onKeyDown={(event) => {
          if (event.altKey || event.ctrlKey || event.metaKey) return;
          if (event.key === "ArrowLeft") visit(route - 1);
          else if (event.key === "ArrowRight") visit(route + 1);
          else if (event.key === "Escape") visit(way.route);
          else return;
          event.preventDefault();
        }}
      >
        <button
          className="journey"
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return;
            swiped.current = false;
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerCancel={() => {
            drag.current = undefined;
          }}
          onPointerUp={(e) => {
            const start = drag.current;
            if (!start || start.id !== e.pointerId) return;
            drag.current = undefined;
            const dx = e.clientX - start.x;
            if (
              Math.abs(dx) > 44 &&
              Math.abs(dx) > 1.35 * Math.abs(e.clientY - start.y)
            ) {
              swiped.current = true;
              visit(route - Math.sign(dx));
            }
          }}
          onClick={(e) => {
            if (e.detail && swiped.current) {
              swiped.current = false;
              return;
            }
            if (here) show("Logros");
            else visit(way.route);
          }}
          aria-label={
            here
              ? "Mi travesía · Ver niveles, racha y logros"
              : "Volver a mi ruta"
          }
          aria-describedby="atlas-status"
        >
          <Landscape
            h={h}
            xp={frame}
            view={here ? undefined : route}
            walking={here && frame < t.xp}
            rest={here && t.rest && !t.earned && frame === t.xp}
            sceneryOnly={!here}
            unlock={here && prior.route < live.route}
          />
          {here ? (
            <>
              <span className="climber-stats">
                <span className="hud player">
                  <Avatar h={h} portrait />
                  <span>
                    <b>{h.name}</b>
                    <span>Nivel {t.level}</span>
                    <span className="bar-xp">
                      <span style={{ width: (frame % 100) + "%" }} />
                    </span>
                    <small>{t.xp % 100} / 100 XP</small>
                  </span>
                </span>
                <span className="hud purse">
                  <span>
                    <Relic index={11} />
                    {t.streak} {t.streak === 1 ? "día" : "días"} <Coin />
                    {wallet(h, t)}
                  </span>
                  <small>
                    {live.altitude} XP · Hoy +{t.earned}
                    <span className="week-earnings"> · Semana +{t.weekXP}</span>
                  </small>
                </span>
              </span>
              <span className="ridge-progress">
                <span className="hud place">
                  <span>
                    <strong>
                      {live.route + 1}/10 · {live.name}
                    </strong>
                    <span className="milestone">
                      {live.done ? "Cima" : landmarks[live.route]?.[live.index]}{" "}
                      · {live.altitude} m
                    </span>
                    <span className="gauge">
                      <i style={{ width: live.percent + "%" }} />
                    </span>
                    <span>
                      Mapa {live.percent}% · Global {live.global}%
                    </span>
                  </span>
                </span>
                <span className="hud forecast">
                  {nextStop ? (
                    <Flag className="next-flag" aria-hidden />
                  ) : !live.done && live.route < last ? (
                    <img src={thumbnail(live.route + 1)} alt="" />
                  ) : (
                    <Trophy />
                  )}
                  <span>
                    <strong>
                      {live.done
                        ? "¡Cima conquistada!"
                        : (nextStop ?? mountains[live.route + 1] ?? "Cima")}
                    </strong>
                    {live.done ? "6.000 m" : "Faltan " + distanceToStop + " XP"}
                  </span>
                </span>
              </span>
              {before < t.xp && (
                <span
                  key={t.xp}
                  className={
                    "xp-rise " + (prior.index !== way.index ? "rank-up" : "")
                  }
                >
                  +{t.xp - before} XP{" "}
                  {way.done && !prior.done
                    ? "· ¡Cima!"
                    : prior.route < way.route
                      ? "· ¡Nuevo mapa!"
                      : prior.index !== way.index
                        ? "· ¡Nivel " + t.level + "!"
                        : ""}
                </span>
              )}
            </>
          ) : (
            <>
              <span className="hud map-note">
                {locked ? <LockKeyhole /> : <Trophy />}
                <span>
                  <strong>
                    {route + 1}/10 · {name}
                  </strong>
                  {status}
                  {locked && (
                    <span className="gauge">
                      <i
                        style={{ width: (t.xp / (route * span)) * 100 + "%" }}
                      />
                    </span>
                  )}
                </span>
              </span>
              <span className="hud place">
                <Undo2 /> Volver a mi ruta
              </span>
            </>
          )}{" "}
        </button>
        <span
          className="atlas-status"
          id="atlas-status"
          aria-live="polite"
          aria-atomic="true"
        >
          Mapa {route + 1} de {last + 1}. {name}. {here ? "Ruta actual. " : ""}
          {status} Nivel {t.level}. {t.xp} XP. Hoy {t.earned}, semana {t.weekXP}
          . Racha de {t.streak} días. Mapa {way.percent}%. Aventura {way.global}
          %. {way.remaining} XP hasta el final del mapa.{" "}
          {here &&
            !way.done &&
            "Próximo destino, " +
              (landmarks[way.route]?.[way.index + 1] ??
                mountains[way.route + 1] ??
                "Cima") +
              ". Faltan " +
              (100 - (way.altitude % 100)) +
              " XP."}
        </span>
        <button
          type="button"
          className="atlas-arrow previous"
          aria-label="Mapa anterior"
          aria-disabled={route === 0}
          onClick={() => visit(route - 1)}
        >
          <ChevronLeft />
        </button>
        <button
          type="button"
          className="atlas-arrow next"
          aria-label="Mapa siguiente"
          aria-disabled={route === last}
          onClick={() => visit(route + 1)}
        >
          <ChevronRight />
        </button>
      </div>
      <CampMenu show={show} newPlayer={!s.explorer} />
      <Ivy />
      <Ivy side="right" />
    </div>
  );
}
const choices = {
  skin: ["Porcelana", "Arena", "Miel", "Canela", "Cacao"],
  hair: ["Castaño", "Negro", "Rubio", "Cobrizo", "Plata"],
  style: ["Corto", "Coleta", "Melena"],
  hat: {
    beanie: "Gorro rojo",
    bare: "Sin gorro",
    green: "Gorro verde",
    sun: "Gorro de sol",
    crown: "Corona de la cima",
  },
  jacket: {
    gold: "Mostaza",
    red: "Amapola",
    blue: "Azul lago",
    mint: "Menta",
    violet: "Brezo",
  },
  bag: {
    leather: "Cuero",
    forest: "Bosque",
    glacier: "Glaciar",
    night: "Nocturna",
  },
  pet: { none: "Sin mascota", bird: "Pájaro", fox: "Zorro", cat: "Gato" },
};
const fields = {
  skin: "Piel",
  hair: "Color de pelo",
  style: "Peinado",
  hat: "Cabeza",
  jacket: "Chaqueta",
  bag: "Mochila",
  pet: "Compañía",
};
export function Character({ s, commit }: Props) {
  const [h, set] = useState<Explorer>(s.explorer ?? { ...starter, name: "" });
  return (
    <form
      className="customize"
      onSubmit={(e) => {
        e.preventDefault();
        if (h.name.trim())
          void commit(
            { ...s, explorer: { ...h, name: h.name.trim() } },
            "Personaje guardado",
          );
      }}
    >
      <div className="fitting">
        <div className="mannequin">
          <Avatar h={h} />
          <Pet pet={h.pet} />
        </div>
        <b>{h.name || "Tu personaje"}</b>
      </div>
      <div className="fields">
        <label className="wide">
          Nombre del personaje
          <input
            required
            maxLength={20}
            autoComplete="off"
            placeholder="Tu nombre de aventura"
            value={h.name}
            onChange={(e) => set({ ...h, name: e.target.value })}
          />
        </label>
        {(Object.keys(fields) as (keyof typeof fields)[]).map((k) => (
          <label key={k}>
            {fields[k]}
            <select
              value={h[k]}
              onChange={(e) =>
                set({
                  ...h,
                  [k]: Array.isArray(choices[k])
                    ? +e.target.value
                    : e.target.value,
                })
              }
            >
              {Object.entries(choices[k]).map(([v, label]) => {
                const gear = shop.find((item) => item.id === v);
                return !gear || h.owned.includes(gear.id) ? (
                  <option key={v} value={v}>
                    {label}
                  </option>
                ) : null;
              })}
            </select>
          </label>
        ))}
        <small className="wide">
          El equipo que consigas en Inventario aparecerá aquí.
        </small>
        <button className="primary wide" disabled={!h.name.trim()}>
          Guardar personaje
        </button>
      </div>
    </form>
  );
}
export function Inventory({ s, commit }: Props) {
  const t = trail(s, today());
  const old = s.explorer ?? starter;
  const [h, set] = useState(old);
  const money = wallet(h, t);
  return (
    <div className="inventory">
      <div className="store-header">
        <div className="mannequin">
          <Avatar h={h} />
          <Pet pet={h.pet} />
        </div>
        <div>
          <h3>
            {h.name} · Nivel {t.level}
          </h3>
          <b>
            <Coin /> {money} monedas disponibles
          </b>
          <small>
            Gana monedas con misiones y niveles. Las compras se guardan al
            confirmar.
          </small>
        </div>
      </div>
      <details>
        <summary>Equipo inicial</summary>
        <div className="actions">
          {(
            [
              ["beanie", "Gorro"],
              ["leather", "Mochila"],
              ["gold", "Chaqueta"],
              ["none", "Sin mascota"],
            ] as const
          ).map(([id, label]) => (
            <button type="button" key={id} onClick={() => set(equip(h, id, t))}>
              {label}
            </button>
          ))}
        </div>
      </details>
      <div className="shelf">
        {shop.map((item) => {
          const owned = h.owned.includes(item.id),
            active = h[item.slot] === item.id,
            locked = t.level < item.level && !owned;
          const preview = { ...h, [item.slot]: item.id };
          return (
            <button
              key={item.id}
              className={active ? "equipped" : ""}
              disabled={active || locked || (!owned && item.price > money)}
              onClick={() => set(equip(h, item.id, t))}
            >
              <div className="sample">
                {item.slot === "pet" ? (
                  <Pet pet={item.id} />
                ) : (
                  <Avatar h={preview} />
                )}
              </div>
              <span>
                {item.name}
                <small>
                  {active ? (
                    <>
                      <Check /> En uso
                    </>
                  ) : owned ? (
                    "Equipar"
                  ) : locked ? (
                    <>
                      <LockKeyhole /> Nivel {item.level}
                    </>
                  ) : (
                    <>
                      <Coin /> {item.price} · Comprar
                    </>
                  )}
                </small>
              </span>
            </button>
          );
        })}
      </div>
      <div className="actions">
        <button disabled={h === old} onClick={() => set(old)}>
          Restablecer
        </button>
        <button
          className="primary"
          disabled={h === old}
          onClick={() => commit({ ...s, explorer: h }, "Inventario guardado")}
        >
          Confirmar equipo
        </button>
      </div>
    </div>
  );
}
export function Expedition({ s }: { s: State }) {
  const t = trail(s, today()),
    current = locationAt(t.xp);
  const [route, visit] = useState(current.route);
  const [marker, pick] = useState<number>();
  const here = route === current.route,
    locked = route > current.route;
  const top = useRef<HTMLDivElement>(null);
  function select(i: number) {
    visit(i);
    pick(undefined);
    top.current?.scrollIntoView({ block: "start" });
  }
  const target = route * span + (marker ?? 0) * 100;
  return (
    <div className="expedition" ref={top}>
      <div className="row">
        <h3>
          {route + 1}/10 · {mountains[route]}
        </h3>
        {!here && (
          <button onClick={() => select(current.route)}>
            Volver a mi ruta
          </button>
        )}
      </div>
      <div className="map-view">
        <Landscape
          h={s.explorer ?? starter}
          xp={t.xp}
          view={route}
          marker={marker}
          sceneryOnly={!here}
        />
      </div>
      <p role="status">
        {marker !== undefined
          ? "Vista previa · " + (landmarks[route] ?? [])[marker]
          : here
            ? current.done
              ? "¡Cima conquistada!"
              : "Estás en " +
                (landmarks[route] ?? [])[current.index] +
                " · " +
                current.altitude +
                " m"
            : locked
              ? "Bloqueado"
              : "Superado"}
        {target > t.xp
          ? " · Faltan " + (target - t.xp) + " XP"
          : here && !current.done
            ? " · " + (100 - (t.xp % 100)) + " XP al siguiente hito"
            : ""}
      </p>
      <div className="route-map">
        {(landmarks[route] ?? []).map((name, i) => {
          const goal = route * span + i * 100;
          return (
            <button
              key={name}
              aria-pressed={i === (marker ?? (here ? current.index : -1))}
              onClick={() => pick(i)}
            >
              {goal > t.xp ? (
                <LockKeyhole />
              ) : here && i === current.index && !current.done ? (
                <Flag />
              ) : (
                <Check />
              )}
              <span>
                {name}
                <small>{goal} XP</small>
              </span>
            </button>
          );
        })}
      </div>
      <h3>Ascenso global · {current.global}%</h3>
      <p>
        Nivel {t.level} · {t.xp} XP · Hoy +{t.earned} · Semana +{t.weekXP} ·
        Racha de {t.streak} días
      </p>
      <p>
        {current.name} · {current.percent}%{" "}
        {current.done
          ? "· Cima alcanzada"
          : "· " +
            current.remaining +
            " XP hasta " +
            (mountains[current.route + 1] ?? "la cima")}
      </p>
      <div className="summit-list">
        <strong>
          <Trophy /> Cima · {summit} XP
        </strong>
        {mountains
          .map((name, i) => {
            const future = i > current.route,
              active = i === current.route && !current.done;
            return (
              <button
                key={name}
                onClick={() => select(i)}
                aria-current={active ? "step" : undefined}
                className={future ? "future" : ""}
              >
                {future ? <LockKeyhole /> : active ? <Flag /> : <Check />}
                <img src={thumbnail(i)} alt="" />
                <span>
                  {i + 1} · {name}
                  <small>
                    {i * span} XP ·{" "}
                    {future
                      ? "Faltan " + (i * span - t.xp) + " XP"
                      : active
                        ? "Actual · " + current.percent + "%"
                        : "Superado"}
                  </small>
                </span>
              </button>
            );
          })
          .reverse()}
      </div>
      <small>
        Cada mapa abarca 600 XP. Al coronar la cima sigues acumulando XP y
        niveles.
      </small>
    </div>
  );
}
export function Missions({ s }: { s: State }) {
  const t = trail(s, today());
  const tasks = [
    {
      name: "En camino",
      hint: "Registra un avance o repasa una ficha",
      value: t.earned ? 1 : 0,
      max: 1,
      gold: 5,
    },
    {
      name: "Paso firme",
      hint: "Estudia 25 minutos en total",
      value: t.minutes,
      max: 25,
      gold: 10,
    },
    {
      name: "Memoria de montaña",
      hint: "Guarda una ronda de repaso",
      value: t.reviewedToday,
      max: 1,
      gold: 5,
    },
  ];
  return (
    <div className="missions">
      <div className="row">
        <h3>Misiones de hoy</h3>
        <b>
          <Coin /> {wallet(s.explorer ?? starter, t)} monedas
        </b>
      </div>
      {tasks.map((q) => (
        <section key={q.name}>
          <div className="row">
            <b>{q.name}</b>
            <b>
              {q.value >= q.max ? <Check /> : <Coin />}{" "}
              {q.value >= q.max ? "Ganadas · " : ""}+{q.gold}
            </b>
          </div>
          <p>{q.hint}</p>
          <progress value={Math.min(q.value, q.max)} max={q.max} />
          <small>
            {Math.min(q.value, q.max)} de {q.max}
          </small>
        </section>
      ))}
      <div className="row">
        <b>
          <Trophy /> Cofre de nivel
        </b>
        <b>
          <Coin /> +10
        </b>
      </div>
      <p>
        Faltan {100 - (t.xp % 100)} XP para el nivel {t.level + 1}. Las
        recompensas se añaden automáticamente. Cada misión se cobra una vez al
        día, según la hora de Madrid. Si corriges el historial, el saldo se
        recalcula.
      </p>
      {t.rest && (
        <small>
          Hoy tienes descanso. Puedes dejar estas misiones para otro día sin
          perder tu racha.
        </small>
      )}
    </div>
  );
}
