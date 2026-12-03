# Recorrido de la demostración — revisión del 3 de diciembre de 2026

Aplicación: https://cna-evaluacion-demo.onrender.com/

Esta guía describe el prototipo. La versión institucional se propone para desarrollo por la D.G. TICs, con esquemas validados por la S-3 y las Direcciones de Armas y Servicios. Los ejemplos son ficticios y la identificación de ingreso es declarada, sin autenticación institucional.

## 1. Entrar

Escriba un nombre ficticio de evaluador y pulse **Entrar a la demostración**. Puede explorar como Evaluador o Consulta de resultados; son recorridos, no permisos de seguridad. El servicio gratuito puede tardar en iniciar después de inactividad.

## 2. Identificar a quién y qué se evalúa

Desde **Nueva evaluación**, seleccione fuerza de tarea, fuerza, arma o servicio, unidad, componente y nivel de adiestramiento. Complete compañía, sección, pelotón e individuo cuando correspondan. Después indique ejercicio, actividad, esquema, evaluador y fecha.

Para el ejemplo central utilice **Preparación de una práctica - esquema común** (ID `prep-comun-v1`, versión 1). Fuerza de tarea, unidad/componente y nivel son campos diferentes. Las denominaciones del catálogo son demostrativas y deben validarse institucionalmente.

## 3. Observar y calificar

Pulse **Continuar a la evaluación**. Cada criterio distingue Observado, Pendiente y No aplica. Seleccione la descripción de la rúbrica y registre la evidencia; en el criterio cuantitativo capture registros completos y registros revisados.

Ejemplo: rúbrica 3 de 4 equivale a 75 puntos; 9 de 10 registros completos equivale a 90%. Con peso de 50% para cada criterio, el resultado completo es 82.5/100. **Cargar ejemplo sencillo** prepara un caso ficticio que puede modificar.

Registre una acción de mejora, responsable y fecha compromiso. Pendiente no se convierte en cero; No aplica requiere justificación. Las escalas ilustran el método y no constituyen calificación oficial.

## 4. Revisar, guardar y recuperar

Pulse **Revisar antes de guardar** y compruebe identidad, criterios, evidencia, calificación y cobertura. Guarde la evaluación. Con conexión, la confirmación del servidor abre el expediente en **Evaluaciones**; sin conexión, aparece como pendiente en el dispositivo hasta sincronizar.

El expediente conserva el esquema, versión, evaluador declarado, fecha, revisión y acción de mejora. **Trazabilidad** muestra el registro de la operación. Esto no equivale a una firma electrónica avanzada ni a una bitácora institucional inmutable.

## 5. Comparar y observar tendencias

Abra **Análisis**, seleccione el esquema común y la agrupación: fuerza de tarea, fuerza, arma/servicio, unidad, compañía, sección, pelotón o individuo. Los filtros permiten acotar el conjunto.

El ejemplo inicial contiene 36 observaciones ficticias de 12 personas, distribuidas en dos fuerzas de tarea, tres fuerzas y tres fechas. No son 36 personas independientes. Si la sesión es anterior, use **Preparar ejemplo Balam / Mixteca**; se agregan los ejemplos una sola vez y se conservan las evaluaciones existentes.

La comparación excluye parciales, versiones y condiciones incompatibles. Muestra el grupo homogéneo de mayor tamaño y permite elegir otro mediante filtros. Agrupar individuos por unidad no certifica el desempeño colectivo. Una tendencia describe el cambio observado; por sí sola no explica su causa.

Para seguir el caso sencillo filtre la primera persona ficticia de Balam/Ejército: 65, 82.5 y 100 en tres observaciones. La primera mejora es de **17.5 puntos**, con los mismos dos criterios observados.

## 6. Revisar el ejemplo de IA

En **Análisis** se muestra una síntesis rotulada como simulación de análisis asistido por IA. Se genera mediante reglas locales: identifica el criterio con menor promedio, resume cambios y propone revisar evidencias y reforzar la práctica. No consulta ChatGPT ni otro modelo, no envía información a terceros y no cambia calificaciones. Ilustra el resultado que una función de IA institucional podría apoyar, con validación humana.

## 7. Crear otro esquema

En **Esquemas** use el constructor gráfico para nombrar el instrumento, describir su propósito y configurar criterios, tipo, peso y evidencia. Revise que los pesos sumen 100% y publique la versión de demostración. La carga JSON permanece como opción técnica. Publicar en el prototipo no sustituye la aprobación de las Direcciones de Armas y Servicios.

## Límites del piloto público

- Use únicamente nombres, unidades, observaciones y datos ficticios.
- Cada navegador tiene su propia sesión temporal de demostración. Compartir la URL no comparte los registros particulares de otra sesión.
- El dispositivo conserva borradores y cola local sin cifrado institucional. No se deben introducir datos reales de personal.
- Cuentas nominales, permisos por organismo, firma electrónica, evidencia adjunta, cifrado local, respaldo institucional y supervisión de seguridad son requisitos de la versión que desarrollaría D.G. TICs.
- Las pruebas locales y la demostración de desconexión no sustituyen el levantamiento ni la validación en el desierto del CNA.
