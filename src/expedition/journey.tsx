import {
  Flame,
  Compass,
  Tent,
  Flag,
  MountainSnow,
  BookOpenCheck,
  Trees,
  Trophy,
  Check,
  Moon,
  Footprints,
} from "lucide-react";
import { landmarks, locationAt } from "./routes.ts";
import { trail } from "./trail.ts";

import { today, type State } from "../domain/model.ts";
import { days } from "../study/forms.tsx";

export function Mark() {
  return (
    <svg viewBox="0 0 40 36" shapeRendering="crispEdges" aria-hidden="true">
      <path
        fill="#ffb452"
        d="M25 1h8v2h2v2h2v7h-2v2h-2v2h-8v-2h-2v-2h-2V5h2V3h2Z"
      />
      <path
        fill="#fff1bc"
        d="M1 27h3v-4h3v-4h3v-5h3V9h3V5h4v5h3v5h3v4h3v-3h3v4h3v4h3v4H1z"
      />
      <path fill="#318473" d="M6 28v-4h4v-4h3v-4h3v4h3v-3h3v5h3v3h3v3z" />
      <path fill="#ffc365" d="M2 30h14v2h8v-2h14v2H26v2H14v-2H2z" />
    </svg>
  );
}
export function PixelBook() {
  return (
    <svg
      className="pixel-book"
      viewBox="0 0 34 27"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      <path fill="#40251d" d="M0 5h3V2h10v1h8V2h10v3h3v19H21v2h-8v-2H0z" />
      <path fill="#cb4e29" d="M1 7h32v15H20v2h-6v-2H1z" />
      <path fill="#deb06a" d="M3 5h28v15h-9v1H12v-1H3z" />
      <path fill="#fff2bb" d="M4 3h8v1h3v2h2V5h4V3h9v15h-8v1h-4v1h-3v-2H4z" />
      <path
        fill="#ae7c46"
        d="M6 7h6v1H6zM6 10h8v1H6zM6 13h7v1H6zM20 7h8v1h-8zM21 10h6v1h-6zM19 13h9v1h-9zM16 5h1v15h-1z"
      />
      <path fill="#e05726" d="M20 15h3v11h-1v-2h-1v2h-1z" />
    </svg>
  );
}
type Stats = ReturnType<typeof trail>;
const count = (n: number) => (n === 1 ? "1 día" : n + " días");
function hint(t: Stats, target: number) {
  if (t.active >= target)
    return "Meta semanal cumplida. Disfruta de lo conseguido.";
  if (
    t.earned &&
    t.week.filter((d) => d.date > today() && !d.rest).length < target - t.active
  )
    return (
      "Hoy sumaste " +
      t.earned +
      " XP. Cada sesión cuenta, también en las semanas cortas."
    );
  if (t.earned)
    return (
      "Hoy ya sumaste " +
      t.earned +
      " XP. " +
      (target - t.active === 1
        ? "Un día más para tu meta."
        : "Te quedan " + count(target - t.active) + " para tu meta.")
    );
  if (t.rest) return "Día de descanso. Tu racha está a salvo.";
  return t.streak
    ? "Una sesión o una ficha mantiene tu racha."
    : "Suma tus primeros 10 XP con una sesión o una ficha.";
}
export function Passport({ s }: { s: State }) {
  const day = today(),
    t = trail(s, day);
  const { route } = locationAt(t.xp),
    stops = landmarks[route] ?? [];
  const medals = [
    {
      Icon: Tent,
      name: "Primera huella",
      why: "Estudia un día",
      won: t.total >= 1,
    },
    {
      Icon: Flame,
      name: "En marcha",
      why: "Alcanza 3 días de racha",
      won: t.best >= 3,
    },
    {
      Icon: Trees,
      name: "A tu ritmo",
      why: "Registra 25 min en un día",
      won: t.longest >= 25,
    },
    {
      Icon: BookOpenCheck,
      name: "Buena memoria",
      why: "Suma 5 repasos puntuables",
      won: t.reviews >= 5,
    },
    {
      Icon: Footprints,
      name: "Fondo",
      why: "Estudia 10 días en total",
      won: t.total >= 10,
    },
    {
      Icon: MountainSnow,
      name: "Primera cumbre",
      why: "Llega al nivel 6",
      won: t.level >= 6,
    },
  ];
  return (
    <div className="passport">
      <div className="j-meta">
        <span>
          <Compass /> Nivel {t.level} · {t.xp} XP
        </span>
        <span>
          <Flame /> Récord de {count(t.best)}
        </span>
      </div>
      <h3>
        Meta semanal · {t.active} de {s.target} días
      </h3>
      <div className="stamp-week">
        {t.week.map(({ date, studied, rest }, i) => (
          <span key={date} aria-current={date === day ? "date" : undefined}>
            <small>{days[i]}</small>
            <b
              className={studied ? "marked" : ""}
              aria-label={
                date +
                " · " +
                (studied ? "Estudiado" : rest ? "Descanso" : "Sin registro")
              }
            >
              {studied ? <Check /> : rest ? <Moon /> : Number(date.slice(-2))}
            </b>
          </span>
        ))}
      </div>
      <p>{hint(t, s.target)}</p>
      <h3>
        Ruta {route + 1} · {100 - (t.xp % 100)} XP para subir
      </h3>
      <div className="route">
        {stops.map((name, i) => {
          const level = route * stops.length + i + 1;
          return (
            <div className={level === t.level ? "here" : ""} key={name}>
              <span>{level < t.level ? <Check /> : level}</span>
              {name}
              {level === t.level && <Flag />}
              <small>{(level - 1) * 100} XP</small>
            </div>
          );
        })}
      </div>
      <h3>
        <Trophy /> Sellos · {medals.filter((m) => m.won).length} de{" "}
        {medals.length}
      </h3>
      <div className="stamps">
        {medals.map(({ Icon, name, why, won }) => (
          <div key={name} className={won ? "won" : ""}>
            <Icon />
            <b>{name}</b>
            <small>{why}</small>
            <small>{won ? "Conseguido" : "Pendiente"}</small>
          </div>
        ))}
      </div>
      <details>
        <summary>Cómo se calculan los puntos y la racha</summary>
        <p>
          El primer avance, minuto o repaso de cada día da 10 XP. Cada minuto
          registrado suma 1 XP hasta 120 al día. Cada ficha distinta repasada
          suma 5 XP hasta cinco fichas al día. Guarda la ronda para que cuente.
        </p>
        <p>
          Cada 100 XP subes de nivel. Tras seis niveles empiezas otra ruta. Los
          puntos se calculan con tu historial. Corregir o deshacer actualiza el
          total.
        </p>
        <p>
          La racha suma los días con actividad. Si dejas pasar un día de estudio
          sin registrar nada, vuelve a cero al día siguiente. Se usa tu horario
          actual de Madrid, incluidas las excepciones. Los descansos no la
          rompen. Sin horario semanal cuentan todos los días salvo descansos
          explícitos.
        </p>
        <p>Puedes ocultar la travesía en Configuración → Preferencias.</p>
      </details>
    </div>
  );
}
