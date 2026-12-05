# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Propósito

Proyecto de curso para aprender patrones de diseño agénticos con TypeScript + [AI SDK](https://ai-sdk.dev) (`ai` v7) y Zod. El código, comentarios y mensajes de consola están en español; mantener ese idioma.

## Comandos

- `npm install` — instalar dependencias (requiere `.env` copiado desde `.env.template` con la API key del proveedor en uso).
- `npm run dev` — ejecutar `src/main.ts` con `tsx` cargando `.env`.
- `npm run watch` — igual que `dev`, recargando al guardar.
- `npm run build` — compilar con `tsc` a `dist/`; `npm start` ejecuta `dist/main.js`.
- `npm run dev -- <opción>` — ejecutar una opción del menú sin preguntar (p. ej. `-- 0` prueba la conexión con el modelo, `-- 4b`).
- `node docs/generar-index.mjs` — regenerar `docs/index.html` tras editar los `.md` de `docs/`. El workflow `.github/workflows/docs.yml` lo regenera y publica en GitHub Pages en cada push a `main` que toque `docs/`.

No hay tests ni linter configurados; `npm run build` sirve como verificación de tipos. Ejecutar un patrón hace llamadas reales (y de pago) al modelo.

## Arquitectura

- **`src/main.ts`** es el punto de entrada: importa `helpers/string-colors.js` (efecto secundario) y muestra un menú interactivo (`node:readline/promises`) construido desde el objeto `OPTIONS`, que carga cada patrón con import dinámico.
- **`src/helpers/selected-model.ts`** centraliza el modelo: exporta un único `model`; las alternativas (Groq, Anthropic, OpenAI, Google, Ollama) quedan comentadas y se cambia de proveedor descomentando el import y el `export const model` correspondientes. Todo el código debe importar `model` desde `helpers/index.js`, nunca instanciar proveedores por su cuenta. La variable de entorno requerida depende del proveedor activo (`GROQ_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`).
- **`src/helpers/create-tracer.ts`** — `createTracer(label)` devuelve `{ onStepEnd, summary }`; se pasa `onStepEnd` a `generateText` para imprimir cada paso (tool calls, resultados, texto, tokens) y `summary()` devuelve `{ steps, totalTokens }`. Un mismo tracer puede compartirse entre varias llamadas para acumular el coste de un flujo. La variable opcional `AI_MAX_CHARS` (por defecto 150) controla el recorte de la traza.
- **`src/helpers/string-colors.ts`** extiende `String.prototype` con getters `.green/.yellow/.blue/.red/.purple` (por eso se usa `'texto'.green` en los `console.log`).
- **`src/actions/`** contiene acciones reutilizables; `get-message-model.ts` es la verificación de conexión con el modelo (variantes simple, con traza y con manejo de errores por status HTTP/código de red).
- **`src/patterns/NN-nombre/nombre.ts`** — un laboratorio por patrón (`01-tool-use`, `02-planning`, `03-reflection`, `04-reAct`, …). Una carpeta puede tener varios laboratorios del mismo patrón (p. ej. `04-reAct/reAct-loop.ts`, `reAct-tarea.ts`, `reAct-detective.ts`), cada uno con su propia opción en el menú (`4a`, `4b`, …). Ojo con las mayúsculas en las rutas: Windows no las distingue, pero `tsc` falla si un import no coincide exactamente con el nombre de la carpeta.
- **`docs/`** — documentación del curso: generales `00`–`08` y una página por patrón en `docs/patrones/NN-nombre.md`. `docs/index.html` es un HTML autocontenido generado desde los `.md` con `docs/generar-index.mjs`; la barra lateral se define en su array `SECTIONS`.

Al añadir un patrón nuevo: entrada en `OPTIONS` (`src/main.ts`); en el `README.md`, un bloque en "Los patrones en un minuto" y una fila en "Patrones incluidos"; página en `docs/patrones/`; entrada en `SECTIONS` de `docs/generar-index.mjs`; filas en `docs/07-comparativa-de-patrones.md`, `docs/00-vision-general.md` y términos nuevos en `docs/08-glosario.md`. Regenerar después `docs/index.html`.

Las páginas de `docs/patrones/` siguen una plantilla fija (descrita en `docs/00-vision-general.md`): 1 ¿Qué es? · 2 Analogía · 3 ¿Qué problema resuelve? · 4 Diagrama sencillo · 5 Caso práctico del laboratorio · 6 Los casos (sin vs con patrón) · *En detalle* · 7 Palabras clave (conceptos + frases literales de las `instructions`/`.describe()` del lab) · 8 En código · 9 Cuándo usarlo · 10 Ejercicios. Todo dato, frase o resultado citado debe salir del `.ts` del lab.

### Particularidades de algunos laboratorios

- `07-code-act` ejecuta código generado por el modelo con `node:vm`, que no es un sandbox de seguridad real.
- `08-routing` y `09-orchestrator` comparten el escenario de la "centralita" con una herramienta disjunta por departamento; el 09 se compara explícitamente con el router del 08.
- `10-parallelization` usa la API real de RAWG y requiere `RAWG_API_KEY`.
- `11-human-loop` es interactivo: pide aprobar herramientas por consola (`ToolApprovalResponse`), así que no sirve para ejecuciones desatendidas.

### Estructura de un laboratorio de patrón

Cada archivo de patrón sigue la misma forma didáctica:

1. Bloque de comentario inicial explicando el patrón y qué problema demuestra.
2. Datos en memoria que el modelo no puede conocer o con restricciones cruzadas (catálogo, escenario, dossier).
3. Variante **sin** el patrón (una sola llamada a `generateText`) frente a una o más variantes **con** el patrón, cada una con su propio `createTracer(...)` y devolviendo `tracer.summary()` (más métricas extra como `score` o `iterations`).
4. Cuando el resultado es verificable, un juez programático determinista (p. ej. `auditBriefing` en reflection) como fuente de verdad, en lugar de confiar en el propio modelo.
5. Una función exportada `<patrón>Main()` que ejecuta todas las variantes, imprime la comparativa con `console.table` y una conclusión.

## Convenciones

- ESM (`"type": "module"`, `module: Node16`): los imports relativos deben llevar extensión `.js` aunque el archivo sea `.ts`. Se usa top-level `await`.
- TypeScript en modo `strict`.
- API de AI SDK v7 usada en el proyecto: `instructions` (no `system`), `onStepEnd` (`onStepFinish` está obsoleto), `tool({ description, inputSchema, execute })`, `stopWhen: isStepCount(n)` como límite de pasos (`stepCountIs` es solo un alias que exporta `ai`), y salida estructurada con `output: Output.object({ schema })` leyendo `output` del resultado.
- La API del AI SDK cambia con frecuencia: antes de escribir código con `ai` o `@ai-sdk/*`, verificar contra la documentación incluida en `node_modules/ai/docs/` y `node_modules/@ai-sdk/<proveedor>/docs/` (ver la skill en `.agents/skills/ai-sdk/SKILL.md`), no de memoria.
