import { reviewCards } from "../study/review.tsx";
import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  Files,
  GraduationCap,
  Layers,
  ListChecks,
  Search,
  Settings,
  ShieldCheck,
  Target,
  Timer,
  ChartNoAxesColumn,
  Calculator,
  CalendarRange,
  Upload,
  type LucideIcon,
} from "lucide-react";
import type { State } from "../domain/model.ts";
import "./guide.css";

type Actions = Record<
  | "hours"
  | "course"
  | "subjects"
  | "goal"
  | "today"
  | "calendar"
  | "settings"
  | "calculate"
  | "import"
  | "short"
  | "cards",
  () => void
>;
type Lesson = {
  title: string;
  icon: LucideIcon;
  group: string;
  steps: string[];
  example?: string;
  label: string;
  action: keyof Actions;
  keywords?: string;
};
const lessons: Lesson[] = [
  {
    title: "Configurar mi horario",
    icon: Clock3,
    group: "Organización",
    action: "hours",
    label: "Abrir mi horario",
    steps: [
      "En Hoy, pulsa Mi horario. Puedes editar cada día o desplegar Escribir mi horario.",
      "Escribe un grupo de días por línea y pulsa Interpretar horario. Revisa los tramos. Dos horas iguales indican descanso.",
      "Para un festivo usa Excepción por fecha. Guarda y pulsa Actualizar plan para repartir de nuevo el trabajo.",
    ],
    example:
      "Lunes a viernes de 17 a 20\nSábado 9:30-12 y 16-18\nDomingo descanso",
  },
  {
    title: "Crear un área y una asignatura",
    icon: GraduationCap,
    group: "Organización",
    action: "course",
    label: "Crear una asignatura",
    steps: [
      "Un área agrupa estudios del mismo tipo. Puedes usar Universidad u Oposiciones, o crear otra desde Nuevo → Nueva área.",
      "Pulsa Nuevo → Nueva asignatura, elige el área y escribe el nombre. Pulsa Crear asignatura.",
      "Para volver a abrirla, entra en Mis objetivos y elige su área.",
    ],
    example: "Universidad → Cálculo → Primer parcial",
  },
  {
    title: "Subir un PDF, apuntes o enlaces",
    icon: Files,
    group: "Exámenes",
    action: "subjects",
    label: "Ver asignaturas",
    keywords:
      "temario recursos TXT imágenes material archivos biblioteca carpetas mover Google Drive",
    steps: [
      "En Biblioteca, abre un área y una asignatura. Arrastra los archivos o pulsa Añadir material. También puedes buscar por examen y vincular el mismo recurso a varias pruebas.",
      "Para traer documentos de Google, conecta Drive y pulsa Importar desde Drive. Los documentos nativos compatibles se convierten en PDF. Revisa los cambios de los archivos autorizados con Revisar Drive. Conserva los originales externos.",
      "En Configuración puedes activar una copia diaria en Drive mientras la app esté abierta y conectada. Las copias consumen espacio.",

      "Elige archivos de hasta 20 MB cada uno, pega el texto o añade un enlace. Selecciona la categoría y pulsa Guardar material.",
      "Para leer un documento sin salir de la agenda, pulsa Leer PDF. Usa la numeración del archivo, incluida la portada.",
    ],
  },
  {
    title: "Fijar un examen y elegir qué entra",
    icon: CalendarDays,
    group: "Exámenes",
    action: "subjects",
    label: "Ir a mis objetivos",
    keywords: "fecha parcial recursos",
    steps: [
      "Abre la asignatura y pulsa Añadir examen. Escribe el nombre y la fecha. Puedes indicar también la hora y el lugar.",
      "Marca solo los materiales que entran en la prueba y pulsa Guardar examen. Usa Añadir recurso si te falta alguno.",
      "El examen ya figura en Calendario. Para reservar sesiones, elige Preparar examen o Planificar por temas.",
    ],
  },
  {
    title: "Repartir páginas o ejercicios",
    icon: BookOpen,
    group: "Exámenes",
    action: "subjects",
    label: "Buscar mi examen",
    keywords: "PDF preguntas tiempo",
    steps: [
      "En la asignatura, pulsa Preparar examen y selecciona el material.",
      "Elige cómo medir el avance. Para un PDF indica la primera y la última página y tu ritmo por hora.",
      "Pulsa Revisar plan. Si falta tiempo, vuelve y ajusta la carga antes de pulsar Aplicar plan.",
    ],
    example:
      "De la página 11 a la 50 hay 40 páginas. A 10 páginas por hora necesitarás 4 horas.",
  },
  {
    title: "Extraer temas y reservar el repaso final",
    icon: ListChecks,
    group: "Exámenes",
    action: "subjects",
    label: "Ver mis exámenes",
    keywords: "índice TXT PDF dificultad automático",
    steps: [
      "En el examen pulsa Planificar por temas. Selecciona un material y pulsa Extraer temas o escribe un tema por línea.",
      "Revisa los títulos. En PDF se usan los marcadores o el texto de las primeras 12 páginas. Si es un escaneo, escribe el índice a mano.",
      "Indica tu nivel y dominio. Si quieres, reserva minutos para la víspera o marca Seguir el orden del índice para completar cada tema antes de empezar el siguiente.",
      "Pulsa Calcular carga y después Guardar temario y plan. Evita programar las mismas páginas por los dos métodos.",
    ],
    example:
      "Límites\nDerivadas | 90\nIntegrales\n\nLa segunda línea fija una duración de 90 minutos.",
  },
  {
    title: "Crear un objetivo y generar sesiones",
    icon: Target,
    group: "Organización",
    action: "goal",
    label: "Crear un objetivo",
    keywords: "tarea calendario planificar",
    steps: [
      "Pulsa Nuevo → Nuevo objetivo. Escoge el tipo, indica qué vas a estudiar y pulsa Continuar.",
      "Indica la cantidad y el ritmo. Añade el plazo si lo conoces. Pulsa Revisar plan.",
      "Si la propuesta encaja, pulsa Guardar y aplicar plan. Si guardas sin redistribuir, usa Actualizar plan cuando quieras programarlo.",
    ],
  },
  {
    title: "Calcular si me da tiempo",
    icon: Calculator,
    group: "Organización",
    action: "calculate",
    label: "Probar la calculadora",
    steps: [
      "En Hoy, abre Calculadora de carga. Indica el número de asignaturas, temas, días y horas disponibles.",
      "Ajusta los minutos por tema, el repaso y el margen para imprevistos. Pulsa Comprobar carga.",
      "Compara varios escenarios sin modificar tu agenda. Usa Ajustar horario si necesitas más tiempo.",
    ],
  },
  {
    title: "Mover una sesión del calendario",
    icon: CalendarRange,
    group: "Organización",
    action: "calendar",
    label: "Abrir calendario",
    keywords: "bloquear editar semana mes día",
    steps: [
      "En Calendario usa Vista para elegir Día, Semana o Mes. Selecciona la fecha que quieras consultar.",
      "En la vista de día pulsa el nombre de una sesión flexible y busca Actualizar sesión debajo del registro.",
      "Modifica la fecha o la hora y marca Bloquear si quieres conservar esa posición al redistribuir. Pulsa Actualizar sesión.",
    ],
  },
  {
    title: "Estudiar con el cronómetro",
    icon: Timer,
    group: "Sesiones",
    action: "today",
    label: "Ir a Hoy",
    keywords: "pomodoro concentración empezar",
    steps: [
      "En Hoy, pulsa Iniciar estudio y elige una tarea o Estudio libre. Usa el cronómetro sin límite, un bloque corto o un Pomodoro de 25 o 50 minutos.",
      "Pulsa Pausar y Reanudar cuando lo necesites. Si cierras la ventana, usa Retomar estudio. Los descansos no suman minutos de estudio.",
      "Al terminar, indica qué completaste. Puedes asignarlo a un objetivo o guardar una sesión libre como actividad terminada en su área.",
    ],
  },
  {
    title: "Registrar avances y productividad",
    icon: ChartNoAxesColumn,
    group: "Sesiones",
    action: "today",
    label: "Ver mi jornada",
    keywords: "estadísticas historial progreso refuerzo",
    steps: [
      "En Hoy pulsa Registrar. Si solo terminaste parte del bloque, escribe la cantidad real o la última página alcanzada.",
      "Opcionalmente valora tu productividad del 1 al 5. Con un 3 se propone reforzar la mitad del tiempo estimado para lo realizado. Revisa la redistribución y confirma.",
      "Sin valoración, pulsa Registrar progreso. Consulta Progreso y carga para comparar lo registrado con lo previsto.",
    ],
  },
  {
    title: "Crear y practicar fichas de repaso",
    icon: Layers,
    group: "Sesiones",
    action: "cards",
    label: "Ver mis fichas",
    keywords: "tarjetas flashcards pregunta respuesta",
    steps: [
      "Al registrar una sesión, marca Crear ficha de repaso. Escribe una pregunta y su respuesta y guarda el progreso.",
      "Abre Fichas de repaso en Hoy o en la asignatura. Intenta responder antes de pulsar Ver respuesta.",
      "Elige Otra vez, Difícil o Bien. Pulsa Guardar ronda para actualizar la próxima fecha.",
    ],
    example: "¿Cuál es la derivada de x²?\n2x",
  },
  {
    title: "Recuperar sesiones atrasadas",
    icon: CalendarDays,
    group: "Sesiones",
    action: "today",
    label: "Revisar mi jornada",
    keywords: "pendientes no realizadas parcial",
    steps: [
      "Si quedan sesiones de días anteriores sin cerrar, en Hoy aparecerá el aviso para Revisar.",
      "Confirma si terminaste cada sesión, si no la hiciste o cuántas unidades avanzaste.",
      "Comprueba los cambios y pulsa Aplicar plan. Solo se reparte el trabajo pendiente.",
    ],
  },
  {
    title: "Estudiar menos tiempo hoy",
    icon: Clock3,
    group: "Sesiones",
    action: "short",
    label: "Ajustar el día",
    keywords: "descanso imprevisto reorganizar",
    steps: [
      "En Hoy pulsa Hoy tengo menos tiempo y elige los minutos que todavía tienes disponibles.",
      "Revisa qué sesiones se mueven y cuánto queda sin asignar. Pulsa Aplicar plan para guardar el cambio de hoy.",
    ],
  },
  {
    title: "Importar objetivos o el calendario de academia",
    icon: Upload,
    group: "Datos",
    action: "import",
    label: "Abrir importación",
    keywords: "CSV ICS JSON DOCX",
    steps: [
      "Pulsa Nuevo → Importar para cargar objetivos desde un archivo. Revisa la vista previa y los posibles duplicados antes de guardarlos.",
      "Si solo quieres archivar un PDF para leerlo, usa Añadir material en su asignatura.",
      "Para pegar fechas y temas de una academia utiliza Nuevo → Calendario de academia. Revisa el calendario antes de confirmar.",
    ],
  },
  {
    title: "Guardar una copia o cambiar de móvil",
    icon: ShieldCheck,
    group: "Datos",
    action: "settings",
    label: "Abrir configuración",
    keywords:
      "backup seguridad restaurar JSON sincronizar ordenador PC dispositivo navegador",
    steps: [
      "Los datos se guardan en este navegador. Antes de cambiar de equipo o borrar datos, entra en Configuración → Datos locales y pulsa Exportar copia JSON.",
      "Guarda el archivo en un lugar privado. Puede incluir apuntes y documentos. En el otro equipo, abre la app y elige Restaurar copia.",
      "Comprueba el resumen. Restaurar reemplaza la agenda activa y, si usas una cuenta sincronizada, el cambio también llegará a la nube.",
      "Inicia sesión con Google. Marca Mantener la sesión iniciada solo en tu propio dispositivo. Para salir, pulsa tu nombre en Hoy y elige Cerrar sesión. En Configuración → Cuenta y sincronización puedes comprobar el estado de tu agenda.",
      "Conecta Drive para los adjuntos. Si hay cambios en otro equipo, pulsa Actualizar desde la nube. Si has editado en ambos, elige qué versión conservar. En Datos locales puedes descargar la copia del último conflicto.",
    ],
  },
  {
    title: "Llevar la agenda a otro calendario",
    icon: CalendarRange,
    group: "Datos",
    action: "settings",
    label: "Ir a datos locales",
    keywords: "ICS Google Outlook avisos notificaciones",
    steps: [
      "En Configuración → Datos locales pulsa Exportar agenda ICS.",
      "Importa el archivo en tu calendario y configura allí los avisos. Repite la exportación después de cambiar el plan.",
    ],
  },
  {
    title: "Crear tu personaje y conseguir equipo",
    icon: GraduationCap,
    group: "Sesiones",
    action: "today",
    label: "Ir al campamento",
    keywords: "mapa expedición inventario mascotas monedas misiones cofre",
    steps: [
      "En Hoy, pulsa Crear personaje, elige tu aspecto y una mascota y guarda los cambios. Puedes volver a Personaje para cambiar de equipo.",
      "Abre Misiones para ver tus recompensas. Ganas 5 monedas al estudiar, 10 al registrar 25 minutos y 5 al repasar una ficha. Cada nivel da otras 10 monedas.",
      "En Inventario, elige un objeto disponible y pulsa Confirmar equipo. Usa Mapa para explorar la subida sin modificar tu avance.",
      "En concentración, el personaje camina con el cronómetro. Guarda los minutos reales al terminar para consolidar el avance.",
    ],
  },
  {
    title: "Subir de nivel y mantener la racha",
    icon: Target,
    group: "Sesiones",
    action: "today",
    label: "Ver mi travesía",
    keywords: "experiencia xp sellos medallas puntos logros",
    steps: [
      "La bandera naranja marca el siguiente destino. Cada 100 XP llegarás a otro hito. Los que dejas atrás tienen una bandera verde con una marca de verificación.",
      "Durante el estudio verás una previsión de la subida. Al pausar, el personaje consulta el mapa. En los descansos toma una bebida caliente. Solo sumas XP al guardar lo que has estudiado.",
      "En Hoy, desliza el paisaje o usa las flechas para explorar los diez mapas. Pulsa Mapa para ver los hitos y Logros para consultar tus sellos. Cada 600 XP desbloqueas un tramo. Al llegar a 6.000 XP coronas la cima y puedes seguir subiendo de nivel.",
      "Suma 10 XP por un día con actividad, un punto por minuto registrado hasta 120 y 5 por ficha diferente repasada hasta cinco al día. Cada 100 XP subes de nivel.",
      "Los días libres de tu horario no rompen la racha. Puedes ocultar la travesía en Configuración → Preferencias.",
    ],
  },
  {
    title: "Cambiar el tema y la meta semanal",
    icon: Settings,
    group: "Datos",
    action: "settings",
    label: "Abrir preferencias",
    keywords: "oscuro claro ajustes",
    steps: [
      "En el móvil pulsa el engranaje. En el ordenador abre Configuración.",
      "En Preferencias elige Claro, Oscuro o Sistema. La luna o el sol de la cabecera permiten cambiar rápidamente.",
      "En Meta semanal elige cuántos días quieres estudiar. Consulta tu avance desde Hoy.",
    ],
  },
];
const plain = (v: string) =>
  v
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
export function Guide({ s, actions }: { s: State; actions: Actions }) {
  const [search, type] = useState(""),
    [group, filter] = useState("Todo");
  const hasCards = reviewCards(s).length > 0;
  const done = [
    s.week.some(([a, b], i) => b > a || s.extra[i]?.some(([a, b]) => b > a)),
    s.courses.length > 0,
    s.goals.some((g) => !g.cancel),
    !!s.log.length,
  ];
  const path = [lessons[0]!, lessons[1]!, lessons[6]!, lessons[9]!];
  const next = done.indexOf(false);
  const filtered = lessons.filter(
    (l) =>
      (group === "Todo" || group === l.group) &&
      plain(search.trim())
        .split(/\s+/)
        .every((word) =>
          plain(
            [l.title, l.keywords, l.example, l.group, l.label, ...l.steps].join(
              " ",
            ),
          ).includes(word),
        ),
  );
  return (
    <div className="guide">
      <section className="guide-start">
        <div className="row">
          <h2>Primeros pasos</h2>
          <small>{done.filter(Boolean).length} de 4 completados</small>
        </div>
        <div className="guide-path">
          {path.map(({ action, icon: Icon }, i) => (
            <button
              key={action}
              onClick={actions[action]}
              className={done[i] ? "finished" : next === i ? "suggested" : ""}
            >
              <span>{done[i] ? <Check /> : <Icon />}</span>
              <span>
                {["Mi horario", "Asignatura", "Objetivo", "Primera sesión"][i]}
                <small>
                  {done[i]
                    ? "Completado"
                    : next === i
                      ? "Siguiente paso"
                      : "Pendiente"}
                </small>
              </span>
            </button>
          ))}
        </div>
      </section>
      <div className="guide-head">
        <h2>Cómo usar Cumbre</h2>
        <label>
          <Search />
          <input
            type="search"
            aria-label="Buscar en la guía"
            placeholder="Buscar una función…"
            value={search}
            onChange={(e) => type(e.target.value)}
          />
        </label>
      </div>
      <div className="guide-tabs">
        {["Todo", "Organización", "Exámenes", "Sesiones", "Datos"].map((v) => (
          <button key={v} aria-pressed={group === v} onClick={() => filter(v)}>
            {v}
          </button>
        ))}
      </div>
      <div className="guide-list" key={group + search}>
        {filtered.map(
          ({ title, icon: Icon, action, label, steps, example }) => (
            <details key={title}>
              <summary>
                <Icon />
                <b>{title}</b>
                <ChevronDown />
              </summary>
              <div className="guide-body">
                <ol>
                  {steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
                {example && (
                  <div className="guide-example">
                    <b>Ejemplo</b>
                    {example}
                  </div>
                )}
                <button
                  className="active"
                  onClick={
                    action === "cards" && !hasCards
                      ? actions.today
                      : actions[action]
                  }
                >
                  {action === "cards" && !hasCards
                    ? "Ir a Hoy para crear una ficha"
                    : label}
                  <ArrowRight />
                </button>
              </div>
            </details>
          ),
        )}
        {!filtered.length && (
          <div className="guide-body">
            <p role="status">
              No hay coincidencias. Prueba con «horario», «PDF» o «fichas».
            </p>
            <button
              className="active"
              onClick={() => {
                type("");
                filter("Todo");
              }}
            >
              Mostrar toda la guía
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
