# 03 · Guía de uso

[← Helpers](./02-helpers-y-utilidades.md) · [Índice](./README.md) · [Siguiente: 01 Tool use →](./patrones/01-tool-use.md)

## 1. Requisitos

- Node.js reciente (con soporte de `--env-file`, Node 20.6+).
- Una API key del proveedor que vayas a usar (o Ollama instalado localmente).

## 2. Instalación

```bash
# 1. Copiar la plantilla de variables de entorno
cp .env.template .env        # en PowerShell: Copy-Item .env.template .env

# 2. Editar .env y descomentar SOLO la key del proveedor activo
#    ANTHROPIC_API_KEY=sk-ant-...

# 3. Instalar dependencias
npm install

# 4. Probar la conexión (opción 0 del menú)
npm run dev -- 0

# (Opcional) Probar la configuración alternativa con LangChain
npm run dev -- 0b
```

### Variables de entorno (`.env`)

| Variable | Cuándo | Dónde se obtiene |
|----------|--------|------------------|
| `GROQ_API_KEY` | Proveedor Groq | https://console.groq.com/keys |
| `OPENAI_API_KEY` | Proveedor OpenAI | https://platform.openai.com/account/api-keys |
| `ANTHROPIC_API_KEY` | Proveedor Anthropic (activo por defecto) y configuración alternativa LangChain (`0b`) | https://platform.claude.com/settings/workspaces/default/keys |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Proveedor Google | https://aistudio.google.com/api-keys |
| `RAWG_API_KEY` | Solo el patrón 10 (Parallelization) | https://rawg.io/apidocs |
| `AI_MAX_CHARS` | Opcional: largo máximo de cada línea de traza (por defecto 150) | — |

## 3. Comandos

| Comando | Qué hace |
|---------|----------|
| `npm run dev` | Ejecuta `src/main.ts` con `tsx`, cargando `.env`. Muestra el menú. |
| `npm run dev -- <opción>` | Ejecuta directamente la opción (`1`, `2`, `3`, `4a`, `4b`, `4c`, `5`…`11`, `0`, `0b`). |
| `npm run watch` | Igual que `dev`, recargando al guardar. |
| `npm run build` | Compila con `tsc` a `dist/` (sirve como **verificación de tipos**). |
| `npm start` | Ejecuta `dist/main.js` (tras `build`). |

## 4. El menú

```
Patrones disponibles:
  1) Tool use
  2) Planning
  3) Reflection
  4a) ReAct — cadena de aprobación (organigrama)
  4b) ReAct — clima en Ottawa (API real, desambiguación)
  4c) ReAct — detective (descartar hipótesis)
  5) Prompt chaining — anuncio de 280 caracteres (gate + reintentos)
  6) Plan-and-Execute — plan completo, ejecución por código
  7) CodeAct — el modelo escribe código en vez de JSON (node:vm)
  8) Routing — centralita: clasificar y transferir una sola vez
  9) Orchestrator-Workers — una llamada, tres departamentos
  10) Parallelization — plan + fan-out + integración (API RAWG)
  11) Human-in-the-loop — aprobación condicional de reembolsos (interactivo)
  0) Probar conexión con el modelo
  0b) Probar conexión con el modelo (LangChain · ChatAnthropic)

¿Qué patrón quieres ejecutar?
```

| Opción | Archivo | Función |
|:-:|---------|---------|
| `1` | `src/patterns/01-tool-use/tool-use.ts` | `toolUseMain()` |
| `2` | `src/patterns/02-planning/planning.ts` | `planningMain()` |
| `3` | `src/patterns/03-reflection/reflection.ts` | `reflectionMain()` |
| `4a` | `src/patterns/04-reAct/reAct-loop.ts` | `reActSimpleMain()` |
| `4b` | `src/patterns/04-reAct/reAct-tarea.ts` | `reActWeatherMain()` |
| `4c` | `src/patterns/04-reAct/reAct-detective.ts` | `reActDetectiveMain()` |
| `5` | `src/patterns/05-prompt-chaining/prompt-chaining.ts` | `promptChainingMain()` |
| `6` | `src/patterns/06-plan-and-execute/plan-execute.ts` | `planAndExecuteMain()` |
| `7` | `src/patterns/07-code-act/code-act.ts` | `codeActMain()` |
| `8` | `src/patterns/08-routing/multi-routing.ts` | `routingMain()` |
| `9` | `src/patterns/09-orchestrator/orchestrator.ts` | `orchestratorWorkersMain()` |
| `10` | `src/patterns/10-parallelization/parallelization.ts` | `parallelizationMain()` |
| `11` | `src/patterns/11-human-loop/human-loop.ts` | `humanInTheLoopMain()` |
| `0` | `src/actions/get-message-model.ts` | `getMessageFromModelWithTrace()` |
| `0b` | `src/actions/get-message-langchain.ts` | `getMessageFromLangChain()` |

## 5. Cómo leer la salida

1. **Traza por paso** (`┌─ [etiqueta] step N · X tokens`): qué herramientas se llamaron, qué devolvieron y qué texto produjo el modelo.
2. **Respuesta** de cada variante (en verde).
3. **Auditoría** (si el laboratorio tiene juez): `✓` / `✗` por requisito y `→ n/m`.
4. **COMPARATIVA** con `console.table`: `steps`, `totalTokens` y, según el laboratorio, `score`, `iterations` o `retries`.
5. **Conclusión** del patrón.

## 6. Cambiar de proveedor o de modelo

Edita `src/helpers/selected-model.ts`:

```ts
// 1. Comenta el activo
// import { anthropic } from '@ai-sdk/anthropic';
// export const model = anthropic('claude-haiku-4-5');

// 2. Descomenta el que quieras
import { groq } from '@ai-sdk/groq';
export const model = groq('openai/gpt-oss-120b');
```

Y asegúrate de que la variable de entorno correspondiente esté en `.env`.

### Alternativa: probar otro modelo con LangChain

Sin tocar `selected-model.ts`, puedes probar otro modelo con LangChain en `src/helpers/selected-model-langchain.ts`:

```ts
import { ChatAnthropic } from '@langchain/anthropic';

export const langchainModel = new ChatAnthropic({
  model: 'claude-sonnet-5-5', // cámbialo por el modelo que quieras probar
});
```

Pruébalo con `npm run dev -- 0b`. Usa la misma `ANTHROPIC_API_KEY`. **Los patrones no usan esta configuración**: un modelo de LangChain no se puede pasar a `generateText`. Detalle en [Helpers](./02-helpers-y-utilidades.md#selected-model-langchaints--modelo-alternativo-con-langchain).

> 💡 Ejecutar el mismo laboratorio con modelos distintos es uno de los mejores ejercicios del curso: los modelos pequeños fallan más en las variantes "sin patrón", y el patrón cierra la brecha.

## 7. Crear un patrón nuevo

```mermaid
flowchart LR
    A["Crear carpeta<br/>src/patterns/07-nombre/"] --> B["Crear nombre.ts<br/>siguiendo la plantilla"]
    B --> C["export async function nombreMain()"]
    C --> D["Añadir entrada en OPTIONS<br/>de src/main.ts"]
    D --> E["npm run build<br/>(verifica tipos y rutas)"]
    E --> F["npm run dev -- 7"]
```

Plantilla mínima:

```ts
/**
 * PATRÓN: Nombre
 * --------------
 * Qué problema demuestra.
 */
import { generateText } from 'ai';
import { createTracer, model } from '../../helpers/index.js';

const TASK = '...';

async function withoutPattern() {
  const tracer = createTracer('sin-patron');
  const { text } = await generateText({ model, prompt: TASK, onStepEnd: tracer.onStepEnd });
  console.log(text.green);
  return tracer.summary();
}

async function withPattern() {
  const tracer = createTracer('con-patron');
  // ... el patrón
  return tracer.summary();
}

export async function nombreMain() {
  const a = await withoutPattern();
  const b = await withPattern();
  console.table({ 'Sin patrón': a, 'Con patrón': b });
}
```

Entrada en `main.ts`:

```ts
'7': {
  label: 'Nombre del patrón',
  run: async () =>
    (await import('./patterns/07-nombre/nombre.js')).nombreMain(),
},
```

> Recuerda: extensión `.js` en el import y mayúsculas exactas en la ruta.

## 8. Problemas frecuentes

| Síntoma | Causa probable | Solución |
|---------|----------------|----------|
| `401` / `403` | API key ausente o incorrecta | Revisa `.env` y que la variable coincida con el proveedor activo |
| `429` | Rate limit | Espera, o cambia a un modelo más pequeño |
| `404` | Identificador de modelo inválido | Revisa `selected-model.ts` |
| `ECONNREFUSED` | Ollama no está corriendo | `ollama serve` |
| `0b`: `model: … was not found. It was retired on …` | El modelo de LangChain fue retirado | Cambia `model` en `selected-model-langchain.ts` |
| `0b`: `temperature: Extra inputs are not permitted` | Se pasó `temperature` al `ChatAnthropic` | Quita `temperature` de la configuración |
| `Cannot find module '.../xxx.js'` | Falta `.js` o mayúsculas incorrectas en la ruta | Corrige el import |
| `Opción no válida: "x"` | La clave no existe en `OPTIONS` | Usa una de las del menú |
| 4b sin clima | Sin internet / Open-Meteo caído | La tool devuelve `{ error }`; reintenta |
