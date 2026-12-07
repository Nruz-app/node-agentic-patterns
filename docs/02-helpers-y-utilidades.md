# 02 · Helpers y utilidades

[← Arquitectura](./01-arquitectura.md) · [Índice](./README.md) · [Siguiente: Guía de uso →](./03-guia-de-uso.md)

Todos los helpers se importan desde un único *barrel*:

```ts
// src/helpers/index.ts
export * from './create-tracer.js';
export * from './selected-model.js';
export * from './string-colors.js';
```

```ts
// En cualquier patrón
import { createTracer, model } from '../../helpers/index.js';
```

---

## `selected-model.ts` — el modelo centralizado

Exporta **un único** `model`. Las alternativas están comentadas: para cambiar de proveedor se descomenta su `import` y su `export const model`, y se comenta el activo.

**Proveedor activo actualmente:** Anthropic → `anthropic('claude-haiku-4-5')`.

| Proveedor | Paquete | Ejemplo de modelo en el archivo | Variable de entorno |
|-----------|---------|---------------------------------|---------------------|
| Groq | `@ai-sdk/groq` | `groq('openai/gpt-oss-20b')`, `groq('openai/gpt-oss-120b')` | `GROQ_API_KEY` |
| Anthropic | `@ai-sdk/anthropic` | `anthropic('claude-haiku-4-5')` ✅ activo | `ANTHROPIC_API_KEY` |
| OpenAI | `@ai-sdk/openai` | `openai('gpt-5-mini')` | `OPENAI_API_KEY` |
| Google | `@ai-sdk/google` | `google('gemini-2.5-flash')` | `GOOGLE_GENERATIVE_AI_API_KEY` |
| Ollama (local) | `ollama-ai-provider-v2` | `ollama('gpt-oss')` | — (requiere `ollama serve`) |

```mermaid
flowchart LR
    ENV[".env<br/>XXX_API_KEY"] --> PROV["proveedor<br/>(anthropic, groq, ...)"]
    PROV --> M["export const model"]
    M --> P1["tool-use.ts"]
    M --> P2["planning.ts"]
    M --> P3["..."]
    M --> A0["get-message-model.ts"]
```

> **Regla:** nunca instanciar un proveedor dentro de un patrón. Todo importa `model` desde `helpers/index.js`.

---

## `selected-model-langchain.ts` — modelo alternativo con LangChain

Segunda configuración de modelo, **independiente** de `selected-model.ts`, para probar otro modelo con [LangChain](https://js.langchain.com) sin tocar la principal.

```ts
// src/helpers/selected-model-langchain.ts
import { ChatAnthropic } from '@langchain/anthropic';

// Usa la misma variable de entorno ANTHROPIC_API_KEY del .env
export const langchainModel = new ChatAnthropic({
  model: 'claude-sonnet-5-5',
});
```

| | `selected-model.ts` | `selected-model-langchain.ts` |
|---|---|---|
| Paquetes | `ai` + `@ai-sdk/*` | `@langchain/anthropic` + `@langchain/core` |
| Export | `model` | `langchainModel` |
| Se llama con | `generateText({ model, ... })` | `langchainModel.invoke('...')` |
| En el barrel `index.ts` | ✅ Sí | ❌ No (importar por ruta directa) |
| Compatible con `createTracer` / patrones | ✅ Sí | ❌ No |

```mermaid
flowchart LR
    ENV[".env<br/>ANTHROPIC_API_KEY"] --> LC["new ChatAnthropic(...)"]
    LC --> LM["export const langchainModel"]
    LM -->|"import() dinámico"| A0B["get-message-langchain.ts<br/>(opción 0b)"]
```

- **Por qué no está en el barrel:** `ChatAnthropic` se crea al importar el archivo y falla si falta `ANTHROPIC_API_KEY`. Como todos los patrones importan `helpers/index.js`, meterlo ahí rompería el proyecto para quien use otro proveedor.
- **Por qué los patrones no lo usan:** un modelo de LangChain no es un `LanguageModel` del AI SDK; `generateText` no lo acepta.
- **Sin `temperature`:** la API respondió `temperature: Extra inputs are not permitted` al pasar `temperature: 0`.

---

## `create-tracer.ts` — traza y contador de coste

`createTracer(label)` devuelve un objeto con dos funciones:

| Miembro | Qué hace |
|---------|----------|
| `onStepEnd(event)` | Se pasa a `generateText`. Incrementa `steps`, suma `usage.totalTokens` e imprime el paso. |
| `summary()` | Devuelve `{ steps, totalTokens }` acumulados. |

### Formato de la traza

```
  ┌─ [con-herramientas] step 1 · 812 tokens
  │  TOOL  → findCourses({"text":"TypeScript"})
  │  TOOL  → findCourses({"text":"Docker"})
  │  RESULT← {"found":1,"courses":[{"id":"ts-01", ...
  │  RESULT← {"found":1,"courses":[{"id":"dkr-05", ...
  └─
  ┌─ [con-herramientas] step 2 · 1040 tokens
  │  TEXT  → Juntos costarían 30,38 USD con el 20% de descuento...
  └─
```

- `TOOL →` cada llamada a herramienta con sus argumentos.
- `RESULT ←` lo que devolvió la herramienta.
- `TEXT →` el texto que generó el modelo en ese paso.
- Todo se recorta a **`AI_MAX_CHARS`** caracteres (por defecto **150**, configurable en `.env`).

### Un tracer compartido entre varias llamadas

Un mismo tracer se puede pasar a **varias** llamadas a `generateText`. Así se mide el coste de un **flujo completo** (p. ej. Planning: plan + N pasos + síntesis):

```mermaid
sequenceDiagram
    participant P as Patrón
    participant T as tracer
    participant G as generateText

    P->>T: createTracer("con-planificación")
    P->>G: llamada 1 (plan) onStepEnd=tracer.onStepEnd
    G->>T: onStepEnd (steps=1, tokens+=x)
    P->>G: llamada 2 (paso 1)
    G->>T: onStepEnd (steps=2, tokens+=y)
    P->>G: llamada N (síntesis)
    G->>T: onStepEnd (steps=N, tokens+=z)
    P->>T: summary()
    T-->>P: { steps: N, totalTokens: x+y+...+z }
```

`AI_MAX_CHARS` también se exporta y lo reutiliza el laboratorio 4c para recortar su "rastro ReAct".

---

## `string-colors.ts` — colores en consola

Extiende `String.prototype` con *getters* de solo lectura que envuelven el texto en códigos ANSI:

| Getter | Código ANSI | Uso típico en el proyecto |
|--------|-------------|---------------------------|
| `.green` | `\u001B[32m` | Respuestas del modelo, ✓ de auditoría |
| `.yellow` | `\u001B[33m` | Advertencias ⚠️, nº de paso |
| `.blue` | `\u001B[34m` | Títulos de sección, etiquetas |
| `.red` | `\u001B[31m` | ✗ de auditoría, errores |
| `.purple` | `\u001B[35m` | Tokens, pensamientos (4c) |

Incluye `declare global { interface String { readonly green: string; ... } }` para que TypeScript acepte `'texto'.green`. Se importa una sola vez en `main.ts`.

---

## `actions/get-message-model.ts` — verificación de conexión

Pide al modelo que responda `"OK, todo listo!"`. Tres variantes:

| Función | Qué añade | ¿En el menú? |
|---------|-----------|--------------|
| `getMessageFromModel()` | Llamada mínima | No |
| `getMessageFromModelWithTrace()` | Traza + `console.table(summary)` | **Sí, opción `0`** |
| `getMessageFromModelFailSafe()` | `try/catch` con diagnóstico por tipo de error | No |

## `actions/get-message-langchain.ts` — verificación con LangChain

`getMessageFromLangChain()` (opción **`0b`** del menú) carga `langchainModel` con `import()` dinámico, le pide `"OK, todo listo!"` con `.invoke()` e imprime:

- la respuesta (`response.text`) en verde;
- un `console.table` con `modelo`, `inputTokens`, `outputTokens` y `totalTokens`, sacados de `response.usage_metadata`.

Si algo falla (API key ausente, modelo retirado, parámetro no permitido), un `try/catch` imprime el error completo y una pista sobre `ANTHROPIC_API_KEY` y el archivo del modelo.

### Diagnóstico de errores (`FailSafe`)

```mermaid
flowchart TD
    E["catch(error)"] --> S{"APICallError?<br/>status HTTP"}
    S -->|"401 / 403"| K["API key inválida o sin permisos<br/>¿renombraste .env.template?"]
    S -->|"429"| R["Rate limit<br/>espera o usa un modelo más pequeño"]
    S -->|"404"| N["El modelo no existe<br/>revisa selected-model.ts"]
    S -->|">= 500"| X["Problema del proveedor<br/>reintenta más tarde"]
    S -->|"sin status"| C{"código de red<br/>error.cause.code"}
    C -->|"ECONNREFUSED"| O["Nadie escucha<br/>¿ollama serve?"]
    C -->|"ENOTFOUND"| D["DNS<br/>revisa internet / baseURL"]
    C -->|"otro"| U["Error no identificado<br/>console.error(error)"]
```

> ℹ️ En el caso 401/403 el mensaje lista la variable de cada proveedor (`ANTHROPIC_API_KEY`, `GROQ_API_KEY`, `OPENAI_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`): la correcta es la del proveedor activo en `selected-model.ts`.
