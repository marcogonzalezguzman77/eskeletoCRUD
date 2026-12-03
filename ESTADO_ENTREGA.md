# Estado de entrega del demostrador

Este paquete contiene el código fuente del prototipo de evaluación del adiestramiento CNA. Sus datos iniciales y ejemplos son ficticios. El paquete no constituye autorización de uso institucional ni certificación de seguridad.

## Comprobado durante la preparación

- Compilación de producción con Vite completada correctamente.
- 16 pruebas automatizadas aprobadas: reglas de cálculo, validación, sesiones, persistencia local, operaciones repetidas, conflictos y utilidades de la interfaz.
- Esquema `templates/ejemplo_transmisiones_v2.json` validado: ID nuevo, versión 2, cinco criterios y ponderación total de 100.
- Ejemplo de la guía confirmado: resultado parcial de 82.5/100 y cobertura de 50%.
- Fuentes, instrucciones de arranque y guía de demostración incluidas.

Las comprobaciones automatizadas no sustituyen pruebas de campo, capacidad concurrente, restauración, autorización por organismo ni una evaluación de seguridad institucional.

## Pendiente al empaquetar

| Entregable o condición | Estado |
| --- | --- |
| Conexión a MongoDB en una nube de prueba | El código está preparado; la conexión remota no está verificada. |
| Publicación de la aplicación | Pendiente de configurar MongoDB de prueba y verificar el despliegue HTTPS. El código fuente y la configuración de Render no acreditan por sí solos una URL operativa. |
| Autenticación y permisos institucionales | Pendientes. La demo utiliza sesiones de navegador y el evaluador declarado en el formulario. |
| PowerPoint final y video incrustado | Entregables separados, pendientes de exportación, grabación e integración al momento de este paquete. |
| Aceptación institucional y uso de datos reales | Pendientes de responsables, criterios aprobados y pruebas autorizadas. |

## Qué contiene el ZIP

Código `src`, `server`, `shared` y `public`; esquemas de `templates`; pruebas de `tests`; configuración de compilación y despliegue; `README.md`, `GUIA_DEMO.md` y este documento.

No contiene `node_modules`, `dist`, bases locales, datos de sesiones, un archivo `.env` real, credenciales ni registros de ejecución. Después de extraerlo se deben instalar las dependencias y compilar según `README.md`.

El archivo `.env.example` es una plantilla sin credenciales reales. Revise sus valores antes de crear una configuración local. El modo de archivo local se habilita expresamente para pruebas y no se permite como persistencia de producción.

## Siguiente comprobación

Instalar y compilar en el equipo destino; abrir la demo con datos ficticios; completar el recorrido de `GUIA_DEMO.md`; confirmar el almacenamiento real; configurar y verificar la publicación HTTPS y MongoDB de prueba; grabar y reproducir el video antes de insertarlo en el PowerPoint.
