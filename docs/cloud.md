# Cuentas, Drive y recuperación

## Configurar una instalación

1. Utiliza Node 24.12 o posterior, npm ci y un proyecto Firebase Spark sin facturación. Registra una app web, activa Authentication con Google y añade el dominio exacto de Pages a los dominios autorizados. Crea Firestore Standard en modo producción en la región elegida antes de importar información.
2. En un proyecto nuevo y exclusivo para Cumbre publica firestore.rules con `firebase deploy --only firestore:rules --project ID`. En uno compartido revisa primero las reglas existentes. Solo se permite leer la agenda propia por ID y actualizarla con la versión siguiente. No se permite enumerar usuarios.
3. En Google Cloud habilita Drive API en el mismo proyecto. Configura la audiencia, datos de contacto y pantalla de consentimiento para Google y drive.file. Durante las pruebas añade solo cuentas de prueba autorizadas. Revisa los requisitos de verificación, privacidad y publicación de OAuth antes de abrir el acceso general.
4. Copia los valores públicos projectId, appId y apiKey del SDK web a las variables VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_APP_ID y VITE_FIREBASE_API_KEY en .env.local o en Variables de Actions del repositorio. Restringe la clave web a los orígenes y API necesarios. No incluyas secretos OAuth, tokens ni claves administrativas. La protección real la proporcionan las reglas y la identidad de Google. Vuelve a compilar. Si falta configuración, el acceso queda bloqueado.
5. Con Firebase CLI y Java compatibles, ejecuta `firebase emulators:exec --project demo-cumbre --only firestore "node tests/rules.mjs"` y `firebase emulators:exec --project demo-cumbre --only auth,firestore "node tests/devices.mjs"`. Verifica también npm run check y npm run e2e. Antes de importar datos personales prueba el dominio final con dos equipos y un PDF sintético.

Para importar desde Drive, activa Google Picker API en el mismo proyecto. Crea una clave de navegador con restricciones a esa API y a los orígenes permitidos. Configura VITE_GOOGLE_PICKER_KEY en el entorno local y en las variables de Actions. El selector solo se carga al solicitar una importación.

## Biblioteca

- Abre un área y una asignatura. Añade archivos de hasta 20 MB, enlaces o texto. La búsqueda global incluye nombres, asignaturas, categorías, texto guardado y exámenes. El botón Editar y vincular permite asociar un recurso a varios exámenes de la asignatura.
- Para cambiar de categoría o asignatura, pulsa Mover. Si cambias de asignatura se solicita confirmación antes de retirar vínculos con exámenes y objetivos de origen. Se conserva el historial. Para conservar ambas asociaciones dentro de una asignatura usa Editar y vincular.
- Con Drive conectado se usa la ruta Cumbre / área / asignatura / categoría. Al cambiar los nombres de áreas y asignaturas con material sincronizado se reutilizan sus carpetas. Los documentos administrados por Cumbre se mueven cuando el destino cambia. Un original externo se conserva.
- Importar desde Drive abre el selector de Google. Los documentos, hojas de cálculo, dibujos y presentaciones compatibles se exportan como PDF con un máximo de 10 MB por exportación. Las importaciones externas son copias independientes. La app solo ve los archivos autorizados con drive.file. Mover un archivo nuevo a una carpeta desde la interfaz de Drive no da acceso automáticamente. Selecciónalo para autorizarlo.
- Revisar Drive consulta la carpeta al entrar, al recuperar el foco o al pulsar el botón. Revisa antes de importar un archivo nuevo, aplicar cambios de contenido o adoptar un nombre. La falta de acceso o un archivo en la papelera no borra el contenido local. El indicador de cuota corresponde a toda la cuenta de Google.
- En Configuración activa voluntariamente la copia diaria por dispositivo. Se realiza con la agenda sincronizada, la app abierta y un permiso de Drive vigente, según la fecha de Madrid. Cada JSON contiene los adjuntos y ocupa espacio. Las copias anteriores permanecen en Drive hasta que el propietario las retire. Evita activar la opción en varios dispositivos si solo quieres una copia diaria.

## Qué se guarda

Las agendas de invitado anteriores se conservan en el navegador. Iniciar sesión no las sube automáticamente. Al crear una cuenta puedes comenzar de cero o copiar los datos. Si ya hay una agenda remota se impide reemplazarla al entrar. Cerrar sesión conserva la copia local por defecto. En equipos compartidos elige «Cerrar sesión y borrar copia local» tras sincronizar y descargar cualquier copia de conflicto que necesites. La agenda de invitado se conserva. El token temporal de Drive se descarta al salir. Puedes retirar el permiso de Cumbre desde tu cuenta de Google. Al borrar los datos del sitio se pierden los cambios pendientes y las copias locales. Exporta antes un JSON y guárdalo en privado.

Firestore almacena la agenda como un documento por usuario, con un límite preventivo de 950 000 bytes antes de los metadatos. Incluye notas, historial y referencias. El navegador calcula la progresión. Los archivos se guardan en la carpeta Cumbre de Drive con permiso por archivo. El acceso de Drive es temporal y se solicita aparte. Si falta un adjunto o un permiso, la agenda queda pendiente de sincronización hasta que se recupere. Los originales de Drive no se borran al quitar un recurso en la app.

## Resolver problemas

- Los cambios se guardan primero en IndexedDB. Al volver a tener conexión se reintentan. Consulta el estado en Configuración. En Hoy, si no hay una edición abierta, se reciben las novedades automáticamente. En otras vistas usa Actualizar desde la nube para evitar interrumpir una edición.
- Dos ediciones sobre la misma base requieren elegir una agenda completa. No hay fusión automática. Se guarda la versión descartada en Datos locales hasta el próximo conflicto. Descárgala antes de resolver otro.
- Con Drive conectado puedes guardar una copia JSON completa en Cumbre / Copias de seguridad. Para restaurarla, descarga el JSON desde Drive y abre Datos locales → Restaurar copia. Confirma la sustitución solo tras revisar el resumen. Una restauración también se sincroniza si has abierto una cuenta.
- Consulta las cuotas de Spark y Drive estándar. No actives facturación automática. Si la agenda supera el límite, exporta y conserva la copia local. Antes de ampliar la capacidad habrá que dividir el documento en colecciones con versiones independientes.

## Adjuntos locales y compatibilidad

IndexedDB conserva la agenda de invitado, cada perfil y su copia de conflicto bajo claves distintas. Al guardar por primera vez una agenda antigua, Cumbre separa los adjuntos de objetivos y materiales en registros binarios. La clave incluye el perfil, el tipo de elemento y su identificador. Se conservan los identificadores y las copias JSON siguen incluyendo el contenido de los archivos.

La escritura de la agenda, los adjuntos modificados y la eliminación de los adjuntos retirados forman una sola transacción. Si falla, se mantiene la versión anterior. Al abrir la agenda se verifica la huella SHA-256 de cada archivo y se reconstruye su contenido en memoria. Consultar el estado de sincronización no requiere leer los registros binarios. Esta separación local no cambia el límite de tamaño del documento de Firestore.

La prueba `tests/local-files.spec.mjs` comprueba la migración, la sustitución, el borrado y la recuperación tras un fallo de espacio simulado. Para probar dos navegadores con los emuladores, `tests/devices.mjs` admite una ruta opcional al ejecutable de un segundo navegador Chromium en `CUMBRE_SECOND_BROWSER`. Se usan perfiles temporales.

## Copias y conflictos

Las copias automáticas usan siete posiciones semanales. Cada día de la semana sustituye únicamente la copia automática que Cumbre etiquetó para ese día en la carpeta de seguridad. Las copias anteriores sin etiqueta y las copias manuales se conservan. Se mantiene el formato JSON completo, que incluye los adjuntos.

Antes de enviar una actualización, Cumbre guarda la huella del envío y la versión local. Si el navegador se interrumpe, la siguiente sincronización compara la versión y el contenido remoto antes de confirmar el envío y sustituir la copia de conflicto. Las reglas requieren correo verificado y limitan la carga a 950 000 bytes UTF-8. El despliegue de Pages no publica las reglas de Firestore.


## Pruebas de acceso

La compilación de producción exige una sesión de Firebase. El puerto 4174 sirve esa compilación durante las pruebas de acceso. Para comprobar las demás pantallas con datos ficticios, Playwright compila por separado en modo test dentro de `.tools/test-app` y la sirve en el puerto 4173. Esta segunda compilación nunca se publica. Los emuladores verifican la entrada, la migración de agendas antiguas, las dos duraciones de sesión y el cierre.
