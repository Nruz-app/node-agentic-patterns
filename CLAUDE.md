# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Propósito

Proyecto de curso para aprender patrones de diseño agénticos con TypeScript + [AI SDK](https://ai-sdk.dev) (`ai` v7) y Zod. El código, comentarios y mensajes de consola están en español; mantener ese idioma.

## Comandos

- `npm install` — instalar dependencias (requiere `.env` copiado desde `.env.template` con la API key del proveedor en uso).
- `npm run dev` — ejecutar `src/main.ts` con `tsx` cargando `.env`.
- `npm run watch` — igual que `dev`, recargando al guardar.
- `npm run build` — compilar con `tsc` a `dist/`; `npm start` ejecuta `dist/main.js`.

No hay tests ni linter configurados; `npm run build` sirve como verificación de tipos. Ejecutar un patrón hace llamadas reales (y de pago) al modelo.

## Arquitectura

- **`src/main.ts`** es el punto de entrada: importa `helpers/string-colors.js` (efecto secundario) y muestra un menú interactivo (`node:readline/promises`) construido desde el objeto `OPTIONS`, que carga cada patrón con import dinámico. `npm run dev -- <n>` ejecuta la opción `n` sin preguntar. Al crear un patrón nuevo, agregar su entrada en `OPTIONS`.
- **`src/helpers/selected-model.ts`** centraliza el modelo: exporta un único `model`; las alternativas (Groq, Anthropic, OpenAI, Google, Ollama) quedan comentadas y se cambia de proveedor descomentando el import y el `export const model` correspondientes. Todo el código debe importar `model` desde `helpers/index.js`, nunca instanciar proveedores por su cuenta. La variable de entorno requerida depende del proveedor activo (`GROQ_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`).
- **`src/helpers/create-tracer.ts`** — `createTracer(label)` devuelve `{ onStepEnd, summary }`; se pasa `onStepEnd` a `generateText` para imprimir cada paso (tool calls, resultados, texto, tokens) y `summary()` devuelve `{ steps, totalTokens }`. Un mismo tracer puede compartirse entre varias llamadas para acumular el coste de un flujo. La variable opcional `AI_MAX_CHARS` (por defecto 150) controla el recorte de la traza.
- **`src/helpers/string-colors.ts`** extiende `String.prototype` con getters `.green/.yellow/.blue/.red/.purple` (por eso se usa `'texto'.green` en los `console.log`).
- **`src/actions/`** contiene acciones reutilizables; `get-message-model.ts` es la verificación de conexión con el modelo (variantes simple, con traza y con manejo de errores por status HTTP/código de red).
- **`src/patterns/NN-nombre/nombre.ts`** — un laboratorio por patrón (`01-tool-use`, `02-planning`, `03-reflection`, `04-reAct`, …). Una carpeta puede tener varios laboratorios del mismo patrón (p. ej. `04-reAct/reAct-loop.ts`, `reAct-tarea.ts`, `reAct-detective.ts`), cada uno con su propia opción en el menú (`4a`, `4b`, …). Ojo con las mayúsculas en las rutas: Windows no las distingue, pero `tsc` falla si un import no coincide exactamente con el nombre de la carpeta.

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
