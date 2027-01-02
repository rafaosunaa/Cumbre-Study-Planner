# Cumbre 1.0.0-beta.1

Primera versión pública etiquetada para pruebas. [Abrir Cumbre](https://rafaelosuna.dev/Cumbre-Study-Planner/) · [Guía de uso](https://rafaelosuna.dev/Cumbre-Study-Planner/#guia)

## Qué puedes probar

- Crea una asignatura, añade el temario, fija la fecha de examen y revisa cómo encaja en tu horario.
- Inicia una sesión libre o un Pomodoro, registra el avance y guarda una ficha para repasarla más tarde.
- Recorre las montañas con tu personaje. El estudio y los repasos registrados cuentan para la expedición.
- Inicia sesión con Google. Si usabas la agenda de invitado, puedes copiarla al crear tu cuenta. Conectar Drive es opcional.

## Cambios posteriores a la etiqueta beta.1

- Al volver con el botón Atrás, el cronómetro queda en pausa y conserva el tiempo de estudio. Si el temporizador guardado está dañado, puedes iniciar una sesión nueva.
- El simulacro con cero días de margen se programa como máximo en la víspera del examen, si hay tiempo disponible.
- Al deshacer un plan se evitan sesiones duplicadas. Las copias conservan las sesiones pasadas aunque después reduzcas el temario pendiente.
- La vista previa del plan identifica cambios de día y hora, incluso cuando la duración es la misma.

## Correcciones de esta beta

- El indicador de carga respeta la víspera del examen, el margen de preparación y el inicio previsto. Las sesiones fijas fuera del horario disponible dejan de restar minutos libres.
- Al mover y bloquear una sesión, el planificador reserva su identificador antes de crear bloques nuevos.
- Reducir repasos afecta al trabajo pendiente vinculado a la valoración y al ámbito seleccionado.
- El calendario de academia reconoce títulos repetidos aunque cambien las mayúsculas o los espacios. Las tareas medidas en minutos se calculan a tiempo real. Cambiar el año o el área invalida la propuesta anterior.
- La restauración rechaza una sesión que esté a la vez pendiente y registrada. La sincronización rechaza adjuntos incrustados fuera del formato previsto.
- Configuración muestra la versión instalada y enlaza sus novedades.

## Datos y límites

Se conservan el dominio, el formato de copia JSON y los identificadores. Si ya usabas Cumbre, abre la aplicación en el mismo navegador y perfil. Si aparece el aviso de actualización, pulsa **Actualizar ahora**. Antes de probar cambios grandes, exporta una copia desde Configuración.

Esta beta sigue en evaluación. El indicador de carga es orientativo. La propuesta de planificación comprueba los huecos concretos. Los documentos que todavía no has abierto pueden requerir conexión y la agenda sincronizada admite hasta 950 000 bytes sin adjuntos.

[Comunicar un fallo](https://github.com/rafaosunaa/Cumbre-Study-Planner/issues) indicando navegador, pasos y resultado esperado. Evita adjuntar tu agenda, correos o materiales personales.
