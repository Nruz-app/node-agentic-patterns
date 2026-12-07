# 01 · Arquitectura del proyecto

[← Visión general](./00-vision-general.md) · [Índice](./README.md) · [Siguiente: Helpers →](./02-helpers-y-utilidades.md)

## Estructura de carpetas

```
agentic-patterns/
├── .env.template                 ← plantilla de variables de entorno (API keys, AI_MAX_CHARS)
├── package.json                  ← scripts dev / watch / build / start
├── tsconfig.json                 ← ES2022, module Node16, strict
├── CLAUDE.md                     ← guía para asistentes de código
├── docs/                         ← ESTA documentación
└── src/
    ├── main.ts                   ← punto de entrada: menú interactivo
    ├── actions/
    │   ├── get-message-model.ts  ← verificación de conexión con el modelo (opción 0)
    │   └── get-message-langchain.ts ← verificación con LangChain (opción 0b)
    ├── helpers/
    │   ├── index.ts              ← barrel: re-exporta los tres helpers
    │   ├── selected-model.ts     ← el ÚNICO lugar donde se elige proveedor/modelo (AI SDK)
    │   ├── selected-model-langchain.ts ← modelo alternativo con LangChain (NO está en el barrel)
    │   ├── create-tracer.ts      ← traza de pasos + contador de tokens
    │   └── string-colors.ts      ← 'texto'.green / .yellow / .blue / .red / .purple
    └── patterns/
        ├── 01-tool-use/tool-use.ts
        ├── 02-planning/planning.ts
        ├── 03-reflection/reflection.ts
        ├── 04-reAct/
        │   ├── reAct-loop.ts         (4a)
        │   ├── reAct-tarea.ts        (4b)
        │   └── reAct-detective.ts    (4c)
        ├── 05-prompt-chaining/prompt-chaining.ts
        └── 06-plan-and-execute/plan-execute.ts
```

## Diagrama de componentes

```mermaid
flowchart TB
    subgraph CLI["Terminal"]
        U(["Alumno"])
    end

    subgraph ENTRY["src/main.ts"]
        MENU["Menú readline<br/>OPTIONS: Record&lt;string, Option&gt;"]
    end

    subgraph PATTERNS["src/patterns/"]
        P1["01-tool-use<br/>toolUseMain()"]
        P2["02-planning<br/>planningMain()"]
        P3["03-reflection<br/>reflectionMain()"]
        P4["04-reAct<br/>reActSimpleMain()<br/>reActWeatherMain()<br/>reActDetectiveMain()"]
        P5["05-prompt-chaining<br/>promptChainingMain()"]
        P6["06-plan-and-execute<br/>planAndExecuteMain()"]
    end

    subgraph ACTIONS["src/actions/"]
        A0["get-message-model<br/>getMessageFromModelWithTrace()"]
    end

    subgraph HELPERS["src/helpers/ (index.ts)"]
        H1["selected-model.ts<br/>export const model"]
        H2["create-tracer.ts<br/>createTracer() · AI_MAX_CHARS"]
        H3["string-colors.ts<br/>String.prototype getters"]
    end

    subgraph SDK["Librerías"]
        AI["ai v7<br/>generateText · tool · Output · stopWhen"]
        Z["zod<br/>esquemas"]
        PROV["@ai-sdk/anthropic | groq | openai | google<br/>ollama-ai-provider-v2"]
    end

    subgraph EXT["Servicios externos"]
        LLM[("API del modelo<br/>(de pago)")]
        OM[("Open-Meteo<br/>API pública")]
    end

    U -->|"elige opción / npm run dev -- n"| MENU
    MENU -->|"import() dinámico"| PATTERNS
    MENU -->|"opción 0"| A0
    ENTRY -.->|"import efecto secundario"| H3
    PATTERNS --> H1
    PATTERNS --> H2
    A0 --> H1
    A0 --> H2
    PATTERNS --> AI
    PATTERNS --> Z
    H1 --> PROV
    AI --> PROV
    PROV --> LLM
    P4 -->|"getWeather (4b)"| OM
```

### Cómo se conectan las piezas

1. **`main.ts`** importa `helpers/string-colors.js` (solo por su efecto secundario: añade `.green`, `.blue`… a todos los strings) y construye un menú a partir del objeto `OPTIONS`.
2. Cada entrada de `OPTIONS` tiene un `label` y una función `run` que hace un **import dinámico** del archivo del patrón y llama a su función `<patrón>Main()`. Solo se carga en memoria el patrón elegido.
3. Cada patrón importa **siempre** `model` y `createTracer` desde `../../helpers/index.js`. Ningún patrón instancia un proveedor: si quieres cambiar de modelo, se cambia en un solo sitio (`selected-model.ts`).
4. Los patrones llaman a `generateText` del AI SDK, pasando `onStepEnd: tracer.onStepEnd` para imprimir cada paso y acumular tokens.
5. El AI SDK habla con el proveedor activo, que hace la petición HTTP a la API del modelo.
6. Solo el laboratorio **4b** sale además a internet por su cuenta: la herramienta `getWeather` hace `fetch` a Open-Meteo.

## Secuencia de arranque

Ejemplo: `npm run dev -- 4b`

```mermaid
sequenceDiagram
    autonumber
    actor U as Alumno
    participant NPM as npm / tsx
    participant M as main.ts
    participant P as reAct-tarea.ts
    participant T as createTracer
    participant SDK as ai generateText
    participant LLM as API del modelo

    U->>NPM: npm run dev -- 4b
    NPM->>M: tsx --env-file=.env src/main.ts 4b
    M->>M: import string-colors (efecto secundario)
    M->>M: choice = process.argv[2] = "4b"
    Note over M: Si no hay argumento, muestra el menú<br/>y pregunta con readline
    M->>M: option = OPTIONS["4b"]
    M->>P: await import(reAct-tarea.js)
    M->>P: reActWeatherMain()
    P->>T: createTracer("sin-react")
    P->>SDK: generateText({ model, tools, stopWhen, onStepEnd })
    loop Cada paso del modelo
        SDK->>LLM: petición HTTP
        LLM-->>SDK: texto y/o tool calls
        SDK->>SDK: ejecuta tools (execute)
        SDK->>T: onStepEnd(step)
        T-->>U: imprime traza del paso
    end
    SDK-->>P: { text, steps }
    P->>T: summary()
    T-->>P: { steps, totalTokens }
    P-->>U: console.table(COMPARATIVA) + conclusión
```

## Diagrama de clases (tipos principales)

```mermaid
classDiagram
    direction LR

    class Option {
        +string label
        +run() Promise~unknown~
    }

    class Tracer {
        -number steps
        -number totalTokens
        +onStepEnd(event) void
        +summary() Summary
    }
    class Summary {
        +number steps
        +number totalTokens
    }
    Tracer ..> Summary : devuelve

    class Check {
        +string label
        +boolean passed
    }

    class Course {
        +string id
        +string title
        +number hours
        +number priceUSD
        +level basic|intermediate|advanced
        +number students
    }

    class Villain {
        +string alias
        +string power
        +string counteredBy
        +threat 1..7
        +boolean freesOthers
    }
    class Hero {
        +string alias
        +string specialty
        +number availableHours
    }

    class Employee {
        +string id
        +string name
        +string role
        +number approvalLimitUSD
        +string|null managerId
    }
    Employee --> Employee : managerId

    class GeoMatch {
        +string city
        +string region
        +string country
        +string countryCode
        +number latitude
        +number longitude
        +number population
    }

    class Dossier {
        +string alias
        +string power
        +status en custodia|prófugo
        +string signature
        +string hideout
    }

    class CellStatus {
        +string villain
        +string block
        +number cell
        +number integrity
        +string lastInspection
    }
    class GuardLog {
        +string villain
        +string[] entries
        +number incidents
    }

    note for Course "01 Tool use"
    note for Villain "02 Planning"
    note for Employee "04a ReAct"
    note for GeoMatch "04b ReAct"
    note for Dossier "04c ReAct"
    note for CellStatus "06 Plan-and-Execute"
```

## Anatomía de un laboratorio

Cada archivo `src/patterns/NN-nombre/nombre.ts` sigue esta plantilla:

```mermaid
flowchart TD
    A["1 · Comentario de cabecera<br/>qué patrón y qué problema demuestra"] --> B["2 · Datos en memoria<br/>que el modelo no puede conocer"]
    B --> C["3 · Herramientas (tool) y esquemas Zod"]
    C --> D["4 · Variante A: SIN el patrón<br/>createTracer + generateText"]
    D --> E["5 · Variante B / C: CON el patrón<br/>createTracer propio"]
    E --> F["6 · Juez programático (si aplica)<br/>auditXxx(text) → Check[]"]
    F --> G["7 · export async function xxxMain()<br/>ejecuta variantes · console.table · conclusión"]
```

## Convenciones técnicas

| Convención | Detalle |
|------------|---------|
| ESM | `"type": "module"` y `module: Node16`: los imports relativos **llevan extensión `.js`** aunque el archivo sea `.ts` (`'../../helpers/index.js'`). |
| Top-level `await` | `main.ts` usa `await` fuera de funciones (`await rl.question(...)`, `await option.run()`). |
| `strict` | TypeScript en modo estricto. `npm run build` sirve como verificación de tipos. |
| Mayúsculas en rutas | Windows no distingue mayúsculas, pero `tsc` sí (`forceConsistentCasingInFileNames`): `04-reAct` debe escribirse exactamente así. |
| Idioma | Código, comentarios y mensajes en español. |

### API del AI SDK v7 usada

| Elemento | Uso en el proyecto |
|----------|--------------------|
| `generateText({ model, prompt, instructions })` | Una llamada (que puede tener varios *steps* si hay herramientas). `instructions` reemplaza a `system`. |
| `tool({ description, inputSchema, execute })` | Define una herramienta; `inputSchema` es un esquema Zod. |
| `stopWhen: stepCountIs(n)` / `isStepCount(n)` | **Circuit breaker**: máximo de pasos del bucle de herramientas. `stepCountIs` es un alias. |
| `onStepEnd` | Callback al final de cada paso (sustituye al obsoleto `onStepFinish`). |
| `output: Output.object({ schema })` | Salida estructurada validada por Zod; se lee en `result.output`. |
| `APICallError.isInstance(error)` | Para distinguir errores HTTP del proveedor (en `get-message-model.ts`). |

> ℹ️ La API del AI SDK cambia con frecuencia. Antes de escribir código nuevo, verifica contra `node_modules/ai/docs/` y `node_modules/@ai-sdk/<proveedor>/docs/`.

## Cómo se ejecuta un "step"

Un *step* es **una respuesta del modelo**. Si el modelo pide herramientas, el SDK las ejecuta y, si `stopWhen` lo permite, hace otra llamada con los resultados: eso es otro step.

```mermaid
stateDiagram-v2
    [*] --> LlamarModelo
    LlamarModelo --> RespuestaTexto: el modelo responde texto
    LlamarModelo --> EjecutarTools: el modelo pide tool calls
    EjecutarTools --> onStepEnd
    RespuestaTexto --> onStepEnd
    onStepEnd --> ComprobarStop
    ComprobarStop --> LlamarModelo: hubo tool calls y no se alcanzó stopWhen
    ComprobarStop --> [*]: texto final o límite de pasos
```

> Sin `stopWhen`, `generateText` termina tras **un** step: si el modelo pide una herramienta, se ejecuta, pero el modelo no vuelve a ver el resultado. Por eso los laboratorios con herramientas siempre definen un `stopWhen`.
