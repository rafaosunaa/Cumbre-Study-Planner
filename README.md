# Cumbre · Study Planner

**[Abrir Cumbre](https://rafaelosuna.dev/Cumbre-Study-Planner/) · [Guía](https://rafaelosuna.dev/Cumbre-Study-Planner/#guia) · [Beta 1 y novedades](https://github.com/rafaosunaa/Cumbre-Study-Planner/releases/tag/v1.0.0-beta.1)**

Cumbre convierte el temario y las fechas de examen en una agenda diaria de estudio. Reparte las sesiones entre asignaturas según las horas que tienes libres. Al terminar, puedes registrar tu avance, crear una ficha de repaso y ver cómo sube tu personaje por la montaña.

**Estado del proyecto** · `1.0.0-beta.1` es la primera versión etiquetada para pruebas públicas. Encontrarás el número de versión en Configuración. Consulta el [historial de cambios](docs/releases.md) y [comunica incidencias](https://github.com/rafaosunaa/Cumbre-Study-Planner/issues) con datos ficticios.

[Vista de escritorio](docs/desktop.png) · [Vista móvil](docs/mobile.png) · [Organización del código](docs/architecture.md)

## Acceso con Google

Inicia sesión con Google para abrir tu agenda. En tu propio dispositivo puedes marcar **Mantener la sesión iniciada** para volver directamente a **Hoy** con tu cuenta. Sin marcarla, la sesión termina al cerrar la pestaña. Para salir, pulsa tu nombre y elige **Cerrar sesión**.

Si usabas la agenda de invitado, puedes copiarla al crear una cuenta. Consulta [configuración, privacidad y recuperación](docs/cloud.md).

## Expedición

En **Hoy**, personaliza tu personaje y consulta las misiones. El estudio y los repasos guardados aportan experiencia y monedas. Cada 100 XP subes de nivel y cada 600 XP completas una montaña. En **Mapa** puedes explorar las etapas y en **Inventario** probar equipo antes de confirmar la compra. Las monedas solo se obtienen estudiando.

Cumbre conserva la dirección y el almacenamiento local de Study Planner. La progresión se inspira en [Habitica](https://github.com/HabitRPG/habitica), con gráficos propios y sin penalizaciones por descansar.

## Asignaturas y exámenes

1. Abre un área desde el menú lateral o desde **Mis objetivos**. Pulsa **Nueva asignatura** y escribe su nombre. Cada área mantiene su propia lista.
2. En **Añadir material**, selecciona varios archivos de hasta 20 MB cada uno, guarda una dirección web o pega texto. Clasifícalos por tipo. Guardar material no crea tareas. Los archivos idénticos dentro de la misma asignatura se reutilizan.
3. Pulsa **Añadir examen**. Solo necesita nombre y fecha. Puedes asociar el mismo recurso a varios exámenes y modificar la selección después. La fecha aparece en el calendario y la exportación ICS. La hora es informativa y no reserva un bloque de duración desconocida.
4. Si necesitas sesiones, usa **Preparar examen**, elige el material, estima minutos y revisa cómo encaja en el horario. También puedes crear objetivos medidos en páginas o ejercicios desde **Nuevo objetivo** y elegir una asignatura. **Importar** sigue disponible para convertir listas o documentos en tareas.
5. Exporta una copia JSON desde Configuración para conservar los materiales con la agenda. Los archivos están en el navegador y sujetos a su cuota. La web pública no aloja estos datos.

## Primera jornada

1. En **Hoy → Mi horario**, añade tantos tramos como necesites. Horas iguales indican descanso. Una excepción reemplaza el día entero. Por defecto no hay horas reservadas.
2. Pulsa **Nuevo → Nuevo objetivo**. Selecciona examen, actividad u otro, escribe el nombre y la fecha, añade partes y revisa el cálculo. En un examen puedes reservar tiempo para temas sin concretar. Al añadir una parte conocida baja el contador de estimadas.
3. Comprueba el reparto antes de aplicarlo. La duración del horizonte nunca acorta el cálculo de un plazo activo. Usa **Actualizar plan** para comparar la carga o elegir un área. Los bloques fijos se mantienen.
4. En **Hoy**, inicia una sesión de estudio libre o elige una tarea. Usa el cronómetro, un arranque de 10 minutos o bloques de 25 o 50. Al terminar indica las unidades o la página alcanzada. Valora tu recuerdo para proponer repasos. Completar directamente deja el tiempo real sin medir.
5. Usa **Hoy tengo menos tiempo** para limitar la jornada sin cambiar la semana. Al volver tras días sin abrir, revisa qué sesiones completaste. Deshacer inmediato recupera la instantánea anterior. Deshacer último plan solo modifica asignaciones.
6. Ve a **Configuración** para exportar una copia con adjuntos y registros. Antes de cambiar de equipo, comprueba que la agenda esté sincronizada. Para recibir avisos importa el ICS en un calendario y vuelve a exportar cuando cambie el plan.

En móvil usa el engranaje para abrir los ajustes. En escritorio están al pie del menú lateral. La demo opcional añade un área ficticia que se puede retirar desde Editar área → Mover a papelera.

## Academia

En **Mis objetivos → Calendario de academia**, pega una línea por fecha, por ejemplo, «Tema 1; 40 páginas; 21/12». Selecciona el año de inicio y revisa los cambios propuestos. Los títulos deben ser únicos dentro del área. Una fila sin cantidad propone tres horas. Las fechas repetidas se reconocen por el nombre y el área para actualizar sin duplicar registros.

## Importación

Revisa siempre la vista previa. Se admite una lista de títulos, CSV UTF-8 sin cabecera o JSON con `{"schema":1,"rows":[["Tema A",120,"páginas",12]]}`. Columnas opcionales tras el título, en orden: cantidad, unidad, unidades por hora, fecha límite, fecha fija, hora, identificador externo. Usa fechas ISO. La clave externa debe ser única. Los duplicados se omiten, los cambios se hacen desde la biblioteca.

PDF propone el número de páginas si la primera contiene texto. DOCX propone párrafos. ICS admite eventos locales simples con inicio y fin dentro del día. Revisa manualmente formatos ambiguos y fechas. Un archivo por lote, máximo 20 MB, adjunto al primer elemento nuevo. Las copias incluyen adjuntos y carecen de cifrado. Protégelas.

## Desarrollo

Node 24.12 o posterior y npm. Ejecuta `npm ci`, `npm run dev` y abre la dirección indicada con la ruta `/Cumbre-Study-Planner/`. Para producción, `npm run check` ejecuta reglas de calidad y accesibilidad, TypeScript, pruebas de Node y Vite. Instala Chromium con `npx playwright install --with-deps chromium --only-shell` y ejecuta `npm run e2e`. El puerto 4174 sirve la aplicación de producción y el 4173 sirve una compilación aislada para pruebas con datos ficticios.

En un repositorio público, selecciona GitHub Actions en Settings → Pages. El flujo de main verifica Chromium, Firefox, WebKit y los emuladores de Firebase con Java 25. Publica únicamente dist. Para otro nombre ajusta BASE_PATH y la ruta de pruebas. El service worker almacena recursos estáticos. A partir de esta versión, pulsa Actualizar ahora cuando la nueva versión esté lista.

## Diseño y límites

React, TypeScript, Vite e IndexedDB. [Motor](docs/planner.md) · [Esquema](docs/data-schema.md) · [Pruebas](docs/requirements.md) · [Pendientes](docs/backlog.md) · [Vista móvil](docs/mobile.png).

Horas orientativas dentro de la jornada civil completa, sin descontar automáticamente el reloj actual. Ajusta la excepción del día cuando empieces tarde. Los bloqueos manuales pueden causar conflictos. Las dependencias se programan a partir del día siguiente. El acceso y la sincronización requieren configurar Firebase. No hay OCR, corrección de test ni predicción de notas.

El proyecto no concede por ahora licencia de reutilización. Dependencias directas según sus paquetes: React, React DOM, Zod, Papa Parse y fflate (MIT), idb y lucide-react (ISC), PDF.js y Firebase (Apache-2.0). [Jersey 10](public/jersey-license.txt) se distribuye bajo SIL Open Font License 1.1.

## Preparar y repasar un examen

En una asignatura, añade el temario, vincúlalo al examen y pulsa **Preparar examen**. Puedes elegir páginas, ejercicios, preguntas o minutos para cada recurso. En los PDF nuevos se intenta detectar la extensión localmente. Usa la numeración del archivo, incluida la portada. El porcentaje del examen pondera las unidades realizadas por el tiempo estimado de cada recurso. La alerta indica trabajo pendiente sin hueco en el plan actual.

Desde **Hoy**, abre el PDF de la sesión en su primera página prevista. El cronómetro se pausa al cerrar el diálogo y se recupera con **Retomar** mientras siga el mismo bloque. Registra el tiempo, deja una nota para continuar y, si quieres, escribe una ficha. Abre **Fichas de repaso** y pulsa **Guardar ronda** para aplicar las fechas. Otra vez programa mañana, Difícil en dos días y Bien en 3, 7, 15 o 30 días según los aciertos consecutivos. El historial de siete días suma los minutos registrados y excluye las estimaciones sin registrar.

### Recuperar el inicio

Si una instalación antigua se queda en la portada, abre [la ruta de recuperación](https://rafaelosuna.dev/Cumbre-Study-Planner/?recuperar=1) en el mismo perfil. Con conexión, esta ruta evita la portada antigua y solicita activar la actualización disponible. No borres los datos del sitio. Si la agenda local no responde tras 12 segundos, cierra las demás pestañas y comprueba los permisos de almacenamiento y JavaScript del sitio.

## Planificar por temas y ajustar el estudio

- **Hoy → Mi horario → Escribir mi horario** admite una regla por línea, por ejemplo «lunes a viernes de 17 a 20», «sábado 9:30-12 y 16-18» y «domingo descanso». Revisa el resultado y guarda. Los días omitidos conservan sus tramos. La última regla que menciona un día sustituye sus franjas.
- **Hoy → Calculadora de carga** estima el tiempo diario y el déficit antes de crear objetivos. No modifica la agenda.
- **Asignatura → Examen → Planificar por temas** permite escribir o extraer un índice del material vinculado. Para PDF se utilizan marcadores o texto de las primeras 12 páginas. En TXT se detectan encabezados y listas. Revisa los títulos antes de confirmar. Las imágenes se pueden visualizar. La transcripción de escaneos es manual.
- La estimación multiplica los minutos base por nivel y dominio y redondea hacia arriba a cinco minutos. Ciertos términos técnicos o la selección manual suman un 25 %. Escribe «Tema 1 | 90» para imponer 90 minutos. Los prerrequisitos se adelantan y desbloquean el siguiente tema desde el día siguiente. El repaso final opcional se reserva para la víspera.
- **Registrar → Productividad** permite proponer un refuerzo del 100, 75, 50, 25 o 0 % del tiempo estimado para las unidades realizadas. El refuerzo es independiente de las unidades pendientes. Se muestra una vista previa antes de confirmar. La valoración de recuerdo sigue siendo independiente.
- **Hoy → Revisar** permite confirmar el avance parcial de sesiones de días anteriores. No se asignan minutos reales desconocidos. **Progreso y carga** compara los registros y la previsión de la semana de lunes a domingo. La barra por asignatura pondera por tiempo estimado.

Todo este procesamiento es local y usa reglas explícitas. Tu cuenta sincroniza la agenda con Firebase. Los archivos solo se transfieren al conectar Drive y utilizar las funciones correspondientes.

## Guía integrada

Abre **Guía** desde el menú lateral o desde la barra inferior del móvil. También puedes acceder mediante [el enlace directo](https://rafaelosuna.dev/Cumbre-Study-Planner/#guia). Los cuatro primeros pasos se calculan a partir del horario semanal, las asignaturas, los objetivos activos y las sesiones registradas. El buscador admite palabras sin tilde. Leer los tutoriales no modifica los datos de estudio.

## Mi travesía

En **Hoy**, pulsa el paisaje para consultar la semana, los niveles, el récord y seis sellos de estudio. Puedes ocultarlo en **Configuración → Preferencias**. El progreso se calcula con el historial local, sin clasificación pública.

El primer registro positivo o repaso del día da 10 XP. Cada minuto registrado aporta 1 XP hasta 120 minutos diarios. Cada ficha distinta repasada suma 5 XP hasta cinco fichas al día. Una ronda debe guardarse para que cuente. Cada 100 XP se alcanza otro nivel. Cada ruta tiene seis etapas. Corregir el historial recalcula la puntuación.

Los días civiles siguen la hora de Madrid. La racha se interrumpe al terminar un día de estudio sin actividad. Los descansos se determinan con el horario vigente y sus excepciones, así que cambiar el horario puede recalcular también la racha histórica. Sin horario semanal se consideran todos los días salvo descansos explícitos. Descansar nunca quita puntos.

Cada montaña tiene una panorámica WebP y seis tramos de subida. El personaje sigue el relieve entre los hitos de cada nivel. Al cambiar de mapa, la cámara sube al siguiente tramo y se mantiene la altitud acumulada. Las tipografías [Fraunces](public/fraunces-license.txt) y [DM Sans](public/dm-sans-license.txt) se incluyen localmente bajo SIL Open Font License 1.1.
