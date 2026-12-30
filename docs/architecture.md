# Arquitectura de Cumbre

La aplicación usa React, TypeScript y Vite. El punto de entrada `src/main.tsx` coordina la navegación, las vistas y el guardado. Las carpetas agrupan archivos que suelen cambiar juntos.

| Carpeta | Responsabilidad |
| --- | --- |
| [domain](../src/domain) | Modelo de datos, validación, reparto, carga, horarios y adaptación al progreso. El simulador recibe una fecha civil y trabaja sobre una copia. |
| [data](../src/data) | IndexedDB, adjuntos, formatos de intercambio, importación de documentos y calendario ICS. |
| [sync](../src/sync) | Acceso obligatorio, Firebase, Drive y selector de documentos de Google. |
| [study](../src/study) | Calendario, edición de objetivos, planificación, fichas, sesiones y temporizadores. |
| [library](../src/library) | Asignaturas, exámenes, recursos, conciliación con Drive y lector de PDF. |
| [expedition](../src/expedition) | Personaje, mapa, cielo, experiencia, equipo y rachas. |
| [ui](../src/ui) | Guía, configuración, mensajes y diálogos compartidos. |
| [styles](../src/styles) | Estilos globales en su orden de aplicación. Los estilos específicos de cuenta, guía y biblioteca viven con sus componentes. |

## De una decisión a una agenda guardada

1. La vista construye una propuesta. El [motor](planner.md) recibe las fechas civiles de Madrid, valida los datos y conserva los bloqueos.
2. La confirmación comprueba la revisión en IndexedDB antes de escribir agenda y adjuntos. Otra pestaña con una revisión anterior debe recargar.
3. La [sincronización](cloud.md) compara la versión remota con el último envío confirmado. Las agendas de invitado anteriores se conservan aparte.
4. El mapa y las estadísticas se derivan de los registros. La versión de la aplicación procede de `package.json` y se mantiene separada del [esquema de datos](data-schema.md).

## Comprobaciones al cambiar el código

Usa `npm run check` y `npm run e2e`. Las pruebas del motor importan los módulos de dominio directamente. Las pruebas de cuenta entre navegadores requieren los emuladores, dos perfiles desechables y el proyecto sintético `demo-cumbre`. La integración continua también ejecuta una selección de pruebas en Firefox y WebKit. Un cambio de carpeta debe actualizar las importaciones de la aplicación y las pruebas, incluidas las dinámicas de los emuladores.
