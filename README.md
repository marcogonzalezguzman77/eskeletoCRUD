# Evaluación del adiestramiento — demostrador CNA

Aplicación separada del sistema SAVLE existente. Su propósito es demostrar la captura, el cálculo y la trazabilidad de evaluaciones educativas y administrativas mediante esquemas configurables. Todos los nombres, unidades y resultados iniciales son ficticios.

**Estado del producto:** prototipo para revisión. No es un sistema institucional autorizado ni una certificación del adiestramiento. El código admite MongoDB real; el almacenamiento en archivo solo se habilita explícitamente para pruebas locales.

## Tecnología y estructura

- React y Vite: interfaz adaptable a computadora, tableta y teléfono.
- Node.js y Express: API y entrega de la aplicación compilada.
- MongoDB: almacenamiento central cuando se configura `MONGODB_URI`.
- Service worker: prepara los archivos de la interfaz para volver a abrirla sin conexión después de una primera carga satisfactoria.

```text
src/                  Interfaz React y utilidades
shared/model.js       Esquemas, validación y motor de cálculo compartido
server/index.js       API, sesiones de demostración y persistencia
public/sw.js          Caché de archivos de la interfaz
templates/            Esquema JSON de ejemplo para importación
tests/                Pruebas del modelo, API y utilidades
dist/                 Resultado de npm run build
render.yaml           Configuración inicial propuesta para Render
GUIA_DEMO.md           Recorrido de uso y guion de video
```

## Revisión del 3 de diciembre de 2026

La interfaz incorpora ingreso de demostración, captura guiada en tres pasos, fuerza de tarea, fuerza, arma o servicio, unidad/componente, nivel, ejercicio y actividad. Incluye constructor gráfico de esquemas, comparativas con condiciones equivalentes, tendencias y un ejemplo de análisis asistido por IA expresamente simulado mediante reglas locales. Consulte `GUIA_REVISION_03DIC2026.md` para recorrerla.

El esquema común `prep-comun-v1` tiene dos criterios con peso de 50% cada uno: una rúbrica cualitativa y un porcentaje con numerador/denominador. El caso central pasa de 65 a 82.5 puntos. Se incluyen 36 observaciones ficticias para contrastar agrupaciones y fechas, sin presentarlas como resultados institucionales. Los cuatro instrumentos anteriores se conservan.

La plataforma institucional se propone para desarrollo de la D.G. TICs y posible instalación en un servidor existente, previa revisión de capacidad y seguridad. Este prototipo público sirve para validar la necesidad y las interfaces.

## Requisitos

Node.js 22.12 o posterior, npm y un navegador moderno. Para el modo MERN completo se requiere una instancia MongoDB de prueba y una base exclusiva para este demostrador. No utilice la base de SAVLE ni credenciales de producción.

En una copia nueva del proyecto, instale dependencias y compile:

```powershell
npm install
npm run build
```

Si el paquete incluye `package-lock.json`, puede utilizar `npm ci` para reproducir las versiones resueltas. Los enlaces locales a dependencias usados durante el desarrollo en una computadora no sustituyen una instalación en el equipo destino.

## Inicio local rápido en PowerShell

Abra PowerShell en la carpeta que contiene `package.json`. El siguiente modo sirve para comprobar la interfaz y la API sin instalar MongoDB:

```powershell
$env:NODE_ENV = 'development'
$env:DEMO_FILE_STORE = 'true'
$env:HOST = '127.0.0.1'
$env:PORT = '4180'
Remove-Item Env:MONGODB_URI -ErrorAction SilentlyContinue
npm start
```

Abra **http://localhost:4180** en esa misma computadora. La página **Trazabilidad** y `/api/health` mostrarán **Archivo local explícito**. Los registros se guardan en `data/demo.json`; este modo no debe presentarse como persistencia MongoDB.

## Inicio local rápido en CMD

Abra Símbolo del sistema en la carpeta del proyecto:

```bat
set NODE_ENV=development
set DEMO_FILE_STORE=true
set HOST=127.0.0.1
set PORT=4180
set MONGODB_URI=
npm start
```

Las variables de estos ejemplos afectan esa terminal. Detenga el servidor con **Ctrl+C**. Como el host queda limitado a `127.0.0.1`, este ejemplo no publica la computadora hacia internet ni permite acceso desde otro dispositivo.

## Inicio con MongoDB real

Utilice una instancia de prueba y una base exclusiva, por ejemplo `adiestramiento_demo`. Configure la URI como secreto; no la incluya en el cliente, en una captura de pantalla ni en un repositorio.

Ejemplo de desarrollo contra un MongoDB local ya instalado y administrado por usted:

```powershell
$env:NODE_ENV = 'development'
$env:MONGODB_URI = 'mongodb://127.0.0.1:27017'
$env:MONGODB_DATABASE = 'adiestramiento_demo'
$env:DEMO_FILE_STORE = 'false'
$env:HOST = '127.0.0.1'
$env:PORT = '4180'
npm start
```

En este modo `/api/health` debe devolver `storage: "MongoDB"`. El servidor no cambia silenciosamente a archivo si falla la conexión a MongoDB: el arranque debe corregirse antes de continuar.

El ejemplo `.env.example` no se carga automáticamente con `npm start`. Puede usar variables del proceso como arriba o, después de crear y revisar su archivo `.env`, ejecutar:

```powershell
node --env-file=.env server/index.js
```

No utilice `NODE_ENV=production` sobre el servidor HTTP local: ese modo emite cookies seguras para HTTPS y exige MongoDB. Para una demostración publicada se requiere HTTPS, una URI válida y un `SESSION_SECRET` secreto de al menos 32 caracteres aleatorios.

En desarrollo, si no define `SESSION_SECRET`, el servidor genera uno en cada arranque. Cambiar ese secreto invalida las cookies anteriores y hace que el navegador reciba otra sesión de demostración. Para conservar la misma sesión al reiniciar, use un secreto estable y protegido; no lo publique.

## Funciones implementadas

### Imágenes y video de la evaluación — revisión del 21 de diciembre de 2026

En **Observar y calificar**, seleccione **Imágenes y video de la evaluación** y el criterio que respalda cada archivo. Se aceptan JPG, PNG y WebP hasta 5 MB por imagen, y MP4 o WebM hasta 20 MB por video; máximo seis archivos y 40 MB por evaluación. La vista previa permite revisar y quitar archivos antes de guardar. El expediente conserva la evidencia y permite reproducir video.

Los archivos seleccionados se conservan como binarios en IndexedDB del navegador. Si no hay conexión, la operación permanece en la cola; al sincronizar se envían primero los archivos y después el registro. Los identificadores permiten reintentos sin duplicación. No se incluyen archivos binarios en el JSON de la cola ni en localStorage; exportar ese JSON no respalda los archivos. Conserve sus originales hasta recibir confirmación del servidor.

En MongoDB, los adjuntos se almacenan en GridFS dentro de la misma base configurada, sin usar el disco efímero de Render. Los accesos verifican la cookie de sesión, la evaluación y el criterio; el servidor valida formato, firma inicial, tamaño y límites. La respuesta admite intervalos de bytes para reproducción de video. En pruebas locales explícitas, los archivos se guardan junto al archivo de estado. No se agregan servicios de pago ni nuevas dependencias.

La sesión temporal admite 30 archivos o 60 MB, y el servicio mantiene un límite conjunto de 160 MB de evidencias. Los archivos vencidos se depuran al iniciar y periódicamente mientras el servicio está activo. La autenticación institucional, el análisis antimalware, las políticas institucionales de custodia y el respaldo definitivo siguen pendientes. Las fotografías oficiales incluidas en dos expedientes iniciales se muestran separadamente como **Referencia documental**, con su fuente; no se atribuyen a la evaluación registrada.

| Vista | Funciones disponibles |
| --- | --- |
| Tablero | Muestra sintética, filtros por esquema y versión, promedio, cobertura, acciones y distribución por criterio. |
| Nueva evaluación | Evaluador, unidad, compañía, sección, pelotón, elemento, fase, escalón, fecha, ejercicio, rúbrica, porcentaje, observación y acción de mejora. |
| Evaluaciones | Consulta del expediente, evidencia escrita, edición con revisión, impresión y exportación CSV del esquema seleccionado. |
| Esquemas | Descarga JSON, carga de archivo, vista previa, validación de pesos y estructura, publicación de otro ID/versionado para la demo. |
| Análisis | Media, mediana, rango y tamaño de muestra dentro del mismo instrumento; resumen automático por reglas. |
| Trazabilidad | Actor declarado, fecha UTC, acción y revisión; inspección y respaldo de la cola local. |

La importación técnica requiere un nuevo ID para preservar el esquema original. El servidor conserva el estado **pendiente de validación institucional**. Un registro existente mantiene su instrumento; para aplicar otro se crea una evaluación nueva.

## Reglas de cálculo

- Rúbrica ilustrativa: enteros de 0 a 4; porcentaje: número de 0 a 100.
- Cada observación calificada requiere una nota o referencia de evidencia.
- **Pendiente** significa no observado, y no se convierte automáticamente en cero.
- **No aplica** requiere justificación y se excluye del denominador aplicable.
- Resultado: promedio ponderado de los criterios aplicables observados, normalizados a 0–100.
- Cobertura: peso observado dividido entre peso aplicable. Un resultado parcial se muestra como no concluyente.
- Si todos los criterios son no aplicables, el resultado no se calcula.
- Alerta crítica demostrativa: un criterio marcado crítico con logro menor de 50%; no desaparece por tener un promedio alto.
- Cortes ilustrativos con cobertura completa: 80 o más, sobresaliente; 60 a menos de 80, suficiente; menos de 60, requiere mejora. Estos cortes necesitan aprobación institucional.

Las medias del tablero consideran registros completos del mismo esquema; las observaciones críticas se reportan aparte. Ningún promedio constituye por sí solo una certificación o una comparación válida entre armas y servicios diferentes.

## Captura sin conexión y sincronización

1. Abra la aplicación con conexión al menos una vez y espere a que termine de cargar.
2. Use **Probar sin conexión** para demostrar el flujo sin apagar físicamente la red. El rótulo indica que se trata de una simulación.
3. Registre una evaluación. Se guarda una operación en la cola del navegador antes de intentar enviarla.
4. Restablezca la conexión y pulse **Sincronizar ahora**.
5. Compruebe el expediente y su entrada en la bitácora.

La operación conserva `operationId` y `baseRevision`. Repetir exactamente la misma operación no crea otra evaluación; reutilizar el ID con contenido distinto se rechaza. Un conflicto de revisión se comunica y conserva la cola para revisión. No se reemplaza automáticamente el registro del servidor.

El borrador, la cola y una copia de consulta usan `localStorage` **sin cifrado**. No introduzca datos reales o sensibles. El service worker solo almacena archivos de la interfaz; no almacena respuestas de `/api`. El modo offline físico y la recuperación tras cierre deben comprobarse en los dispositivos del piloto. Borrar los datos del navegador elimina el borrador y la cola locales.

Las sesiones de demostración duran hasta siete días y se distinguen por una cookie del navegador. Las evaluaciones capturadas en un navegador no se comparten automáticamente con otro. Es una separación de sesiones de prueba, no autenticación institucional.

## Pruebas y compilación

```powershell
npm test
npm run build
```

La compilación es necesaria para incorporar cambios de `src/` o `shared/model.js` a la interfaz servida desde `dist/`. `npm run dev` inicia el mismo servidor Node; no inicia Vite ni recompila automáticamente el frontend.

Las pruebas automatizadas cubren reglas, validación, operaciones repetidas, conflictos y utilidades, según los archivos presentes en `tests/`. Un build correcto no acredita revisión visual, uso en campo, capacidad concurrente, funcionamiento MongoDB en una nube concreta ni evaluación de seguridad institucional.

## Limitaciones expresas

- Sin SSO, MFA, cuentas nominales, roles institucionales ni autorización por organismo.
- El evaluador se declara en el formulario. No hay firma electrónica ni flujo institucional de aprobación.
- Los adjuntos tienen resguardo temporal por sesión; aún no existe custodia institucional ni almacenamiento definitivo de evidencias.
- No hay IA generativa: el resumen implementado usa reglas. No cambia calificaciones ni toma decisiones sobre personas.
- No hay integración operativa con SAVLE ni modificaciones a sus servicios, firmware o bases.
- La bitácora de demo está limitada a las últimas 200 entradas por sesión; no es un repositorio de auditoría inmutable.
- Límites de demo: hasta 100 evaluaciones y 20 esquemas por sesión; retención acotada de identificadores de operación.
- No hay sincronización automática entre personas, terminales o distintas sesiones de navegador.
- Los respaldos y la restauración institucional, la gestión de dispositivos, la retención y la supervisión siguen pendientes de diseño y prueba.

## Ruta propuesta para una plataforma institucional

1. Aprobar el proceso, las fuentes, los esquemas y los casos de referencia con S-3 y especialistas de armas y servicios.
2. Definir clasificación, identidad, permisos, custodia de evidencias, retención y responsabilidades con DGTIC y seguridad.
3. Completar revisión y aprobación separadas, evidencia con integridad, sincronización entre terminales y conciliación de conflictos.
4. Preparar entornos separados, base privada, secretos, HTTPS, monitoreo, respaldo, restauración y reversión.
5. Ejecutar pruebas con evaluadores, dispositivos, desconexión, concurrencia y datos autorizados.
6. Autorizar el piloto y después decidir el escalamiento con sus resultados, recursos y costos de operación.

`render.yaml` es una configuración inicial propuesta. Su existencia no confirma que el servicio esté publicado ni que MongoDB esté conectado. La URL, la persistencia y las condiciones de acceso deben verificarse en el despliegue efectivo.
