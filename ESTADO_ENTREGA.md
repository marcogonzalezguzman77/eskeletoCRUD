# Estado del prototipo - revisión del 3 de diciembre de 2026

La revisión incorpora ingreso de demostración, captura guiada con contexto completo, constructor gráfico de esquemas, comparativas homogéneas, tendencias y análisis de IA simulado. Se conservan las sesiones y los registros previos; los campos nuevos no se deben atribuir automáticamente a evaluaciones antiguas.

Pruebas de esta revisión: reglas/API, captura y recuperación de 82.5/100 con cobertura de 100%, cola durante pérdida de red del navegador de prueba y sincronización a revisión 2, cero errores de JavaScript y 25 verificaciones de adaptación a 390, 768 y 1280 píxeles. La prueba funcional usó almacenamiento local explícito y un navegador aislado; no debe presentarse como ensayo de campo ni como nueva comprobación de MongoDB en nube. No se probó recarga de la página sin red.

Consulte `GUIA_REVISION_03DIC2026.md`. Los hechos de publicación y conexión que siguen corresponden a la verificación anterior del 2 de diciembre; el estado de la revisión desplegada se confirma por su commit y recibo de Render.

## Antecedente verificado - 2 de diciembre de 2026

Aplicación de prueba: https://cna-evaluacion-demo.onrender.com

El demostrador MERN usa datos ficticios. Permite revisar esquemas, capturar observaciones y evidencia escrita, calcular resultados, registrar acciones de mejora y consultar estadísticas. No constituye certificación de adiestramiento ni autorización para cargar datos institucionales.

## Comprobado en la nube

- Despliegue HTTPS en Render, plan gratuito, con comprobación /api/health.
- Persistencia en MongoDB Atlas, base adiestramiento_demo.
- Usuario de la aplicación limitado a readWrite en esa base. Acceso de red permitido a los dos rangos de salida de Render autorizados por el titular.
- Registro de una evaluación ficticia y recuperación después de recargar la página.
- Ejemplo calculado: 82.5/100 con cobertura de 50%; conserva el estado parcial no concluyente y las notas de evidencia.
- Bitácora con identificador del registro, revisión y evaluador declarado.

## Alcance de la demostración

Las sesiones de cada navegador están separadas y contienen ejemplos iniciales. Los datos de sesión tienen retención limitada a siete días; el prototipo no sustituye un archivo institucional. Render gratuito puede tardar aproximadamente un minuto en responder después de inactividad.

El resumen de resultados se basa en reglas explicables. No utiliza IA generativa. La propuesta de IA para una etapa posterior requiere fuentes autorizadas y revisión humana.

La prueba del botón «Probar sin conexión» representa una desconexión simulada. La pérdida física de red, el cierre del navegador, la concurrencia y la recuperación en campo requieren validación adicional antes de uso institucional.

## Pendientes institucionales

Identidad y permisos por organismo; aprobación y firma de instrumentos; archivos de evidencia y su custodia; cifrado local; respaldos y restauración; monitoreo; pruebas de carga y seguridad; capacitación y aceptación de S-3/CNA, Direcciones de las Armas y Servicios, D.G. TIC y C.O.C.

La presentación y el video son entregables separados. Su estado final se informa con los archivos entregados; este código no acredita por sí solo que el MP4 ya esté incrustado.

## Contenido del código

Incluye src, server, shared, public, ejemplos de templates, pruebas de tests, configuración de compilación y despliegue, archivo de dependencias bloqueadas y guía de uso. No deben publicarse .env reales, credenciales, sesiones locales ni registros de ejecución. .env.example contiene únicamente valores de ejemplo.
