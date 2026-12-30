# Matriz de verificación de Cumbre

| Puntos | Implementación | Verificación |
|---|---|---|
| 1–4, 6, 7 | Asistente de tres pasos, franjas y excepciones, dificultad, reservas y plazo extendido | planner.mjs y flow.spec.mjs |
| 5, 12 | Academia por título dentro del área, fecha revisada antes de guardar | planner.mjs |
| 8–11, 13–14 | Reparto de pendientes, excepciones rápidas, comparador de déficit, aviso antes de cambiar de área | planner.mjs, areas.spec.mjs y revisión manual |
| 15–17 | Concentración con reloj absoluto, bloques y ritmo mediano | flow.spec.mjs prueba arranque corto, pausa y registro. Falta prueba de larga duración |
| 18–19 | Repaso de recuperación, avance diario, días semanales, riesgo por carga | planner.mjs cubre valoración baja. Semáforo orientativo |
| 20 | Exportación ICS, copia JSON y restauración en navegador | flow.spec.mjs cubre copia y recarga sin conexión. Sin avisos propios en segundo plano |
| Interfaz | Navegación móvil, vista de mes, controles de texto, tema y avisos | Chromium a 390 y 1280 px. Falta revisión completa con lector de pantalla |
| Beta 1 | Carga por plazos, preservación de identificadores, repasos vinculados, academia y versión visible | planner.mjs, academy.spec.mjs y account.spec.mjs |
| Nube | Aislamiento, conflicto, confirmaciones pendientes y cierre de sesión | rules.mjs y devices.mjs en emuladores de Firebase |

Las pruebas usan perfiles de navegador desechables y datos ficticios. El despliegue no incluye documentos del estudiante ni archivos de pruebas.
