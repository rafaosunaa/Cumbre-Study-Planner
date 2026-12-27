# Cuentas, Drive y recuperación

## Configurar una instalación

1. Utiliza Node 24.12 o posterior, npm ci y un proyecto Firebase Spark sin facturación. Registra una app web, activa Authentication con Google y añade el dominio exacto de Pages a los dominios autorizados. Crea Firestore Standard en modo producción en la región elegida antes de importar información.
2. En un proyecto nuevo y exclusivo para Cumbre publica firestore.rules con `firebase deploy --only firestore:rules --project ID`. En uno compartido revisa primero las reglas existentes. Solo se permite leer la agenda propia por ID y actualizarla con la versión siguiente. No se permite enumerar usuarios.
3. En Google Cloud habilita Drive API en el mismo proyecto. Configura la audiencia, datos de contacto y pantalla de consentimiento para Google y drive.file. Durante las pruebas añade solo cuentas de prueba autorizadas. Revisa los requisitos de verificación, privacidad y publicación de OAuth antes de abrir el acceso general.
4. Copia los valores públicos projectId, appId y apiKey del SDK web a las variables VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_APP_ID y VITE_FIREBASE_API_KEY en .env.local o en Variables de Actions del repositorio. Restringe la clave web a los orígenes y API necesarios. No incluyas secretos OAuth, tokens ni claves administrativas. La protección real la proporcionan las reglas y la identidad de Google. Vuelve a compilar. El modo sin variables no carga el SDK.
5. Con Firebase CLI y Java compatibles, ejecuta `firebase emulators:exec --project demo-cumbre --only firestore "node tests/rules.mjs"` y `firebase emulators:exec --project demo-cumbre --only auth,firestore "node tests/devices.mjs"`. Verifica también npm run check y npm run e2e. Antes de importar datos personales prueba el dominio final con dos equipos y un PDF sintético.

## Qué se guarda

En Configuración, el invitado conserva su agenda original en el navegador. Iniciar sesión no la sube automáticamente. Al crear una cuenta puedes comenzar de cero o copiar los datos. Si ya hay una agenda remota se impide reemplazarla al entrar. La cuenta conserva una copia local separada por UID incluso después de salir. No utilices equipos compartidos. Al borrar los datos del sitio se pierden los cambios pendientes y las copias locales. Exporta antes un JSON y guárdalo en privado.

Firestore almacena la agenda como un documento por usuario, con un límite preventivo de 950 000 bytes antes de los metadatos. Incluye notas, historial y referencias. El navegador calcula la progresión. Los archivos se guardan en la carpeta Cumbre de Drive con permiso por archivo. El acceso de Drive es temporal y se solicita aparte. Si falta un adjunto o un permiso, la agenda queda pendiente de sincronización hasta que se recupere. Los originales de Drive no se borran al quitar un recurso en la app.

## Resolver problemas

- Los cambios se guardan primero en IndexedDB. Al volver a tener conexión se reintentan. Consulta el estado en Configuración. En Hoy, si no hay una edición abierta, se reciben las novedades automáticamente. En otras vistas usa Actualizar desde la nube para evitar interrumpir una edición.
- Dos ediciones sobre la misma base requieren elegir una agenda completa. No hay fusión automática. Se guarda la versión descartada en Datos locales hasta el próximo conflicto. Descárgala antes de resolver otro.
- Con Drive conectado puedes guardar una copia JSON completa en Cumbre / Copias de seguridad. Para restaurarla, descarga el JSON desde Drive y abre Datos locales → Restaurar copia. Confirma la sustitución solo tras revisar el resumen. Una restauración también se sincroniza si has abierto una cuenta.
- Consulta las cuotas de Spark y Drive estándar. No actives facturación automática. Si la agenda supera el límite, exporta y conserva la copia local. Antes de ampliar la capacidad habrá que dividir el documento en colecciones con versiones independientes.
