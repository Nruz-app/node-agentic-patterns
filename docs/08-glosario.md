# 08 · Glosario

[← Comparativa](./07-comparativa-de-patrones.md) · [Índice](./README.md)

> Glosario general del curso. Cada página de patrón tiene además su sección **"7. Palabras clave del patrón"**, con los conceptos y las frases exactas de las instrucciones que guían al modelo en ese laboratorio.

| Término | Definición | Dónde aparece |
|---------|-----------|---------------|
| **Agente** | Sistema donde un LLM decide acciones (llamar herramientas, iterar) para cumplir un objetivo, en lugar de responder en una sola pasada. | Todo el curso |
| **Patrón agéntico** | Forma reutilizable de organizar llamadas al modelo, herramientas y código para resolver un tipo de problema. | Todo el curso |
| **Step (paso)** | Una respuesta del modelo dentro de `generateText`. Si pide herramientas y `stopWhen` lo permite, el SDK hace otro step con los resultados. | `createTracer` |
| **Tool / herramienta** | Función que el modelo puede invocar. Se define con `tool({ description, inputSchema, execute })`. | 01, 04, 06–11 |
| **Tool call** | La petición del modelo de ejecutar una herramienta con ciertos argumentos. | Traza `TOOL →` |
| **Tool result** | Lo que devolvió `execute`, que se envía de vuelta al modelo. | Traza `RESULT ←` |
| **LangChain** | Framework alternativo al AI SDK para trabajar con LLMs. En el proyecto solo se usa `ChatAnthropic` (`@langchain/anthropic`) como configuración de modelo alternativa; no es compatible con `generateText`. | `selected-model-langchain.ts`, opción `0b` |
| **`invoke`** | Método de LangChain para hacer una llamada al modelo: `await langchainModel.invoke('...')`. Devuelve un mensaje con `.text` y `.usage_metadata`. | `get-message-langchain.ts` |
| **`instructions`** | Mensaje de sistema en AI SDK v7 (reemplaza a `system`). Define rol y reglas. | Todos |
| **`stopWhen` / circuit breaker** | Límite de pasos (`stepCountIs(n)` / `isStepCount(n)`) para que un bucle de herramientas no sea infinito ni arruine el presupuesto. | 01, 04, 06–11 |
| **Salida estructurada** | `output: Output.object({ schema })`: el modelo devuelve JSON validado por Zod; se lee en `result.output`. | 02, 03, 06, 08, 09, 10 |
| **Esquema Zod** | Definición tipada (`z.object`, `z.enum`, `.describe`) usada para entradas de tools y salidas estructuradas. Las `.describe()` también son prompt. | Todos |
| **Tracer** | `createTracer(label)`: imprime cada step y acumula `steps` y `totalTokens`. Puede compartirse entre llamadas. | Helpers |
| **Juez programático** | Función determinista (regex, `includes`, `length`) que verifica la salida. Fuente de verdad que no se deja engañar por el modelo. | 03, 04c, 05, 06, 07, 08, 09 |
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
| **CodeAct** | Patrón en el que la acción del modelo es un programa ejecutable, no un JSON de herramienta. | 07 |
| **Herramienta atómica** | Tool que hace una sola cosa mínima por llamada (p. ej. "dame el siguiente villano"). Iterar con ellas cuesta un step por elemento. | 07 A |
| **Cursor** | Marcador que devuelve una tool para pedir el siguiente elemento; obliga a avanzar de uno en uno. | 07 A |
| **Sandbox** | Entorno aislado donde se ejecuta el código del modelo. `node:vm` aísla el ámbito, **no** el proceso: no es seguridad real. | 07 |
| **Escape de realm** | Salir del contexto de `vm` (vía `globalThis.constructor.constructor`) y alcanzar el `process` real. | 07 |
| **Router (enrutador)** | Modelo que clasifica una petición en una categoría y la transfiere, sin resolverla. | 08, 09 A |
| **Especialista** | Agente con instrucciones y herramientas de un solo dominio. | 08, 09 |
| **Tools disjuntas** | Herramientas que solo tiene un especialista: una transferencia equivocada no puede resolverse. | 08, 09 |
| **Ground truth** | Respuesta correcta conocida de antemano, contra la que audita el juez. | 08 |
| **Orquestador** | Agente que delega partes de la petición en workers, ve sus resultados e integra la respuesta. No se retira. | 09 |
| **Worker (trabajador)** | Sub-agente que resuelve una subtarea con sus propias herramientas. | 09, 10 |
| **Agente como herramienta** | Tool cuyo `execute` lanza otro agente (`delegateTo` → `runWorker`). | 09 |
| **Petición compuesta** | Petición que necesita varios especialistas a la vez. | 09 |
| **Fan-out / fan-in** | Lanzar varios workers a la vez (`Promise.all`) / juntar sus resultados. | 10 |
| **Integración** | Paso final que une los resultados de los workers y elimina duplicados. | 09, 10 |
| **Encargo autocontenido** | Subtarea que lleva todo el contexto, porque el worker no ve la petición original. | 10 |
| **Latencia** | Tiempo de espera. En paralelo, N tareas tardan lo que la más lenta. | 10 |
| **Human-in-the-loop (HITL)** | Una persona aprueba o rechaza las acciones que importan. | 11 |
| **Gate condicional** | Pausa que solo se activa cuando la acción se sale de la política. | 11 |
| **`toolApproval`** | Opción de `generateText` que decide, por herramienta, si hace falta aprobación (`'user-approval'`) o no (`undefined`). | 11 |
| **`ToolApprovalResponse`** | Respuesta `{ approvalId, approved, reason }` que devuelve la decisión humana al modelo. | 11 |
| **Acción irreversible** | Efecto que no se puede deshacer (devolver dinero, borrar). Candidata a pasar por un gate humano. | 11 |
| **Ledger (libro mayor)** | Registro de efectos ejecutados y de quién los aprobó. | 11 |
| **Alucinación** | El modelo afirma con seguridad algo falso (precios inventados, ciudad equivocada). | 01, 04b |
| **Token** | Unidad en la que el modelo procesa texto (no son letras: por eso no sabe contar caracteres). Base del coste. | 05, tracer |
| **Import dinámico** | `await import('./ruta.js')`: carga el módulo del patrón solo cuando se elige. | `main.ts` |
| **Barrel** | `helpers/index.ts`: re-exporta varios módulos desde un único punto. | Helpers |
