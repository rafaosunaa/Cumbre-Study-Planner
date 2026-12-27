import {
  ArrowUpRight,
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
import { trail, stops } from "./trail.ts";
import { Landscape } from "./landscape.tsx";
import { today, type State } from "./model.ts";
import { days } from "./forms.tsx";

export function Mark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="14" fill="#174e42" />
      <circle cx="32" cy="14" r="6" fill="#ffaf69" />
      <path d="M5 33L19 10 29 27 34 21 43 33 25 36Z" fill="#fff5df" />
      <path d="M15 22l4-7 5 9-5-3-3 3Z" fill="#174e42" />
      <path
        d="M7 37q12-1 17 3 6-4 17-3"
        stroke="#ffe0a6"
        strokeWidth="2"
        fill="none"
      />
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
export function Journey({
  s,
  dark,
  open,
}: {
  s: State;
  dark: boolean;
  open: () => void;
}) {
  const t = trail(s, today());
  return (
    <button
      className="journey"
      onClick={open}
      aria-label="Mi travesía · Ver niveles, racha y logros"
    >
      <Landscape level={t.level} dark={dark} />
      <span className="j-copy">
        <span className="j-meta">
          <span>
            <Compass /> Nivel {t.level}
          </span>
          <span>
            <Flame />{" "}
            {t.streak ? count(t.streak) + " de racha" : "Inicia tu racha"}
          </span>
        </span>
        <strong>{stops[(t.level - 1) % stops.length]}</strong>
        <span className="j-hint">{hint(t, s.target)}</span>
        <span className="j-meter">
          <progress value={t.xp % 100} max="100" />
          {t.xp % 100} / 100 XP
        </span>
      </span>
      <span className="j-link">
        Mi travesía <ArrowUpRight />
      </span>
    </button>
  );
}
export function Passport({ s }: { s: State }) {
  const day = today(),
    t = trail(s, day);
  const route = Math.floor((t.level - 1) / stops.length);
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
