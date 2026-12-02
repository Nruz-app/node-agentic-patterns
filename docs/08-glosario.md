# 08 · Glosario

[← Comparativa](./07-comparativa-de-patrones.md) · [Índice](./README.md)

| Término | Definición | Dónde aparece |
|---------|-----------|---------------|
| **Agente** | Sistema donde un LLM decide acciones (llamar herramientas, iterar) para cumplir un objetivo, en lugar de responder en una sola pasada. | Todo el curso |
| **Patrón agéntico** | Forma reutilizable de organizar llamadas al modelo, herramientas y código para resolver un tipo de problema. | Todo el curso |
| **Step (paso)** | Una respuesta del modelo dentro de `generateText`. Si pide herramientas y `stopWhen` lo permite, el SDK hace otro step con los resultados. | `createTracer` |
| **Tool / herramienta** | Función que el modelo puede invocar. Se define con `tool({ description, inputSchema, execute })`. | 01, 04, 06 |
| **Tool call** | La petición del modelo de ejecutar una herramienta con ciertos argumentos. | Traza `TOOL →` |
| **Tool result** | Lo que devolvió `execute`, que se envía de vuelta al modelo. | Traza `RESULT ←` |
| **`instructions`** | Mensaje de sistema en AI SDK v7 (reemplaza a `system`). Define rol y reglas. | Todos |
| **`stopWhen` / circuit breaker** | Límite de pasos (`stepCountIs(n)` / `isStepCount(n)`) para que un bucle de herramientas no sea infinito ni arruine el presupuesto. | 01, 04, 06 |
| **Salida estructurada** | `output: Output.object({ schema })`: el modelo devuelve JSON validado por Zod; se lee en `result.output`. | 02, 03, 06 |
| **Esquema Zod** | Definición tipada (`z.object`, `z.enum`, `.describe`) usada para entradas de tools y salidas estructuradas. Las `.describe()` también son prompt. | Todos |
| **Tracer** | `createTracer(label)`: imprime cada step y acumula `steps` y `totalTokens`. Puede compartirse entre llamadas. | Helpers |
| **Juez programático** | Función determinista (regex, `includes`, `length`) que verifica la salida. Fuente de verdad que no se deja engañar por el modelo. | 03, 04c, 05, 06 |
| **Score** | Número de checks del juez superados. | 03, 04c, 05, 06 |
| **Rúbrica** | Lista explícita de criterios contra los que se evalúa un texto. Sin rúbrica, la autocrítica es inútil. | 03 |
| **Reflexión ingenua** | Preguntarle al modelo "¿está bien?" sin criterios. Casi siempre dice que sí. | 03 B |
| **Evaluator-Optimizer** | Variante de Reflection con roles separados: un agente genera, otro (distinto) evalúa. | 03 (conclusión) |
| **Gate (compuerta)** | Validación por **código** entre eslabones de una cadena. Un buen gate dice *cuánto* falla, no solo *que* falla. | 05 |
| **Eslabón** | Cada llamada al modelo de una cadena (borrador, corrección…). | 05 |
| **Fallback determinista** | Salida por código cuando se agotan los reintentos (p. ej. `slice`). Garantiza el resultado. | 05 |
| **Reintentos acotados** | Número máximo de correcciones (`MAX_RETRIES`). | 05 |
| **Ciclo ReAct** | Pensamiento → Acción → Observación → Pensamiento… | 04 |
| **Observación** | El resultado de una acción, que el modelo compara con lo pedido antes de decidir la siguiente acción. | 04 |
| **Condición de cierre** | Regla explícita de cuándo el bucle ReAct ha terminado. | 04a, 04b |
| **Acción correctiva** | Acción **distinta** que se ejecuta tras detectar una discrepancia (no repetir la misma). | 04b |
| **Desambiguación** | Elegir la entidad correcta entre varias con el mismo nombre (Ottawa). | 04b |
| **Hipótesis** | Explicación provisional que el agente verifica o descarta con herramientas. | 04c |
| **`thought`** | Campo obligatorio en las tools del 4c para registrar el razonamiento previo a cada acción. | 04c |
| **Plan** | Lista ordenada de pasos producida por el modelo antes de ejecutar. | 02, 06 |
| **Ejecutor** | Código que recorre el plan y ejecuta las herramientas sin el modelo. | 06 |
| **Síntesis** | Llamada final que integra resultados parciales en una respuesta. | 02, 06 |
| **Tarea predecible / adaptativa** | Predecible: los pasos se conocen de antemano. Adaptativa: un paso depende del resultado de otro. | 06 |
| **Alucinación** | El modelo afirma con seguridad algo falso (precios inventados, ciudad equivocada). | 01, 04b |
| **Token** | Unidad en la que el modelo procesa texto (no son letras: por eso no sabe contar caracteres). Base del coste. | 05, tracer |
| **Import dinámico** | `await import('./ruta.js')`: carga el módulo del patrón solo cuando se elige. | `main.ts` |
| **Barrel** | `helpers/index.ts`: re-exporta varios módulos desde un único punto. | Helpers |
