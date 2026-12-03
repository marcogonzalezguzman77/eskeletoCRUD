# Guía de demostración ejecutiva

## Preparación

Use únicamente los datos ficticios que incluye la aplicación. Abra el servidor o la URL de prueba verificada. Mantenga visible el aviso **Demostración ejecutiva**. No grabe credenciales, terminales con secretos, nombres reales ni otras ventanas de trabajo.

Antes de grabar, compruebe:

- Que la página carga y el aviso superior informa si existe conexión con el servidor.
- Que **Trazabilidad** indica el almacenamiento real utilizado: MongoDB o archivo local explícito.
- Que la ventana se ve completa y el texto resulta legible.
- Que no queda una operación pendiente de una demostración anterior.
- Que puede guardar, volver a abrir y consultar un registro de prueba.

Esta guía describe un recorrido. No acredita que ya exista una grabación ni un despliegue publicado.

## Recorrido narrado, aproximadamente tres minutos

| Tiempo orientativo | Acción en pantalla | Narración sugerida |
| --- | --- | --- |
| 00:00–00:20 | Abrir **Tablero**, señalar el aviso ficticio y el selector de esquema. | «El sistema reúne la observación, su evidencia y el seguimiento. Estos resultados son ficticios y se comparan dentro del mismo esquema y versión». |
| 00:20–00:40 | Abrir **Esquemas** y señalar los cuatro instrumentos. Mostrar un JSON descargable. | «Cada arma o servicio conserva un instrumento propio. Los criterios, pesos y versiones se validan antes de aplicarse». |
| 00:40–01:10 | Abrir **Nueva evaluación**. Mostrar evaluador, unidad, compañía, sección, pelotón, elemento, fase y escalón. | «La ficha identifica quién evaluó y qué se observó. Fase y escalón son campos separados. La evidencia acompaña cada calificación». |
| 01:10–01:40 | Completar un criterio cualitativo y otro porcentual, dejando otros pendientes. | «La rúbrica tiene descriptores. Un porcentaje conserva una referencia de su numerador y denominador. La cobertura evita interpretar una evaluación parcial como resultado definitivo». |
| 01:40–02:05 | Activar **Probar sin conexión**, guardar, restablecer y pulsar **Sincronizar ahora**. | «La captura se conserva en este dispositivo. Al recuperar la conexión, se envía una operación identificada para evitar duplicados. El aviso distingue guardado local y recepción del servidor». |
| 02:05–02:30 | Abrir el expediente en **Evaluaciones**. Señalar evidencia, cobertura y acción. | «El resultado mantiene su explicación. El expediente conserva la versión aplicada y permite definir responsable y fecha de mejora». |
| 02:30–02:50 | Abrir **Análisis**. Mostrar tamaño de muestra y resumen por reglas. | «Las estadísticas incluyen contexto y tamaño de muestra. Este resumen usa reglas; una futura IA requerirá fuentes autorizadas y revisión humana». |
| 02:50–03:10 | Abrir **Trazabilidad** y señalar el registro recién creado. | «La bitácora muestra la operación. Para uso institucional siguen pendientes identidad, permisos, firma, custodia de archivos y los controles de operación aprobados». |

La demostración puede durar algo más de tres minutos si se realizan todas las capturas en vivo. Para un video breve, prepare la ficha y las observaciones ficticias antes de iniciar la grabación, conservando visible el paso que se está explicando. No recorte una falla para presentar como exitosa una prueba que no terminó.

## Captura reproducible de ejemplo

Seleccione **Infantería / gestión del adiestramiento, V1**. Conserve los identificadores ficticios predeterminados o escriba otros claramente marcados como prueba.

| Criterio | Situación | Valor | Nota de evidencia ficticia |
| --- | --- | --- | --- |
| Objetivos de aprendizaje comprendidos | Observado | 3 | «Prueba EV-01: el equipo explica el objetivo de la práctica de forma autónoma». |
| Participación y trabajo en equipo | Pendiente | Sin valor | «Observación pendiente en esta demostración». |
| Registros completos / registros revisados | Observado | 90 | «Prueba EV-02: 18 formatos completos de 20 revisados; 18/20 = 90%». |
| Medidas de seguridad documentadas | Pendiente | Sin valor | «Revisión documental pendiente». |
| Retroalimentación y acuerdos de mejora | Pendiente | Sin valor | «Se programará una segunda observación». |

**Resultado esperado de este ejemplo:** 82.5/100 sobre los criterios observados, cobertura 50%, estado parcial no concluyente. La cifra no permite clasificar el desempeño completo. El cálculo es `(25×75 + 25×90) / (25+25)`.

Acción de mejora: «Completar la observación de los tres criterios pendientes». Responsable: «Coordinación de prueba». Fecha compromiso: elija una fecha futura válida para su demostración.

Para mostrar un resultado completo sin cambiar de caso, edite posteriormente el registro y complete los otros criterios con valores y notas reales de esa prueba ficticia. La revisión debe incrementarse y la bitácora debe mostrar la actualización. No use la simulación para representar un resultado real del CNA.

## Comprobar importación de esquemas

1. Entre a **Esquemas**.
2. Cargue `templates/ejemplo_transmisiones_v2.json`.
3. Pulse **Validar archivo** y revise nombre, versión, criterios y pesos.
4. Pulse **Publicar versión de demostración**.
5. Verifique que aparece el nuevo instrumento con estado pendiente de validación institucional.
6. Intente cargar otra vez el mismo archivo. Debe rechazarse porque el ID ya existe, conservando la versión previamente publicada.

El ejemplo tiene cinco criterios y pesos que suman 100. Su ID es distinto del esquema V1. Es un archivo de demostración; no constituye una rúbrica oficial ni reemplaza un instrumento aprobado.

## Pruebas que conviene mostrar o conservar como evidencia

- Guardado conectado: aparece un nuevo expediente y una entrada de bitácora.
- Guardado sin conexión simulada: aumenta la cola, sin afirmar que el servidor ya recibió el dato.
- Sincronización: la cola se vacía y el registro aparece una sola vez.
- Evidencia ausente: el guardado se rechaza cuando se califica un criterio sin nota.
- No aplica sin justificación: el guardado se rechaza.
- Un criterio pendiente: el resultado permanece parcial.
- Esquema con pesos incorrectos: la importación se rechaza.
- Exportación CSV: el archivo corresponde al esquema seleccionado.

La desconexión física, recuperación tras cerrar el navegador, conflicto entre ediciones, acceso desde otro dispositivo y funcionamiento de MongoDB requieren pruebas adicionales. No se consideran demostrados por usar el botón de simulación.

## Video y PowerPoint

Grabe la aplicación funcionando y guarde un MP4. Compruebe la reproducción de inicio a fin y que los rótulos se leen. Inserte ese archivo en la lámina de demostración del PowerPoint y vuelva a reproducirlo desde el modo de presentación. Conserve también el MP4 independiente como respaldo.

Antes de entregar, compruebe la apertura del PowerPoint en el equipo de exposición, la reproducción del video incrustado sin depender de internet y el acceso a la URL real de prueba. Un guion, una captura estática o un enlace de presentación no sustituyen un video reproducible.
