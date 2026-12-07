# Patrones de Diseño Agéntico

## Aprendiendo sobre patrones de diseño para agentes

Este es el repositorio del proyecto para aprender sobre patrones de diseño para agentes de IA con **TypeScript**, el **[AI SDK](https://ai-sdk.dev) v7** y **Zod**.

Cada patrón es un **laboratorio**: ejecuta la misma tarea **sin** el patrón y **con** el patrón, mide el coste (pasos y tokens) y, cuando el resultado se puede verificar, deja que un **juez programático** (código determinista, no el modelo) diga quién acertó. Al final imprime una tabla comparativa y una conclusión: qué compra el patrón y qué cuesta.

> 📚 **Documentación completa:** [`docs/`](./docs/README.md) — arquitectura, flujo de cada patrón, diagramas UML y cada caso de ejemplo en detalle.
> 🌐 **Versión visual:** abre [`docs/index.html`](./docs/index.html) en el navegador (doble clic).
> 🚀 **Versión online:** `https://<usuario-u-organización>.github.io/agentic-patterns/` (publicada automáticamente con GitHub Actions, ver [Publicar la documentación](#publicar-la-documentación-github-pages)).

### Tecnologías

- TypeScript (modo `strict`, ESM)
- Node.js + [`tsx`](https://www.npmjs.com/package/tsx)
- [AI SDK](https://www.npmjs.com/package/ai) v7
- [Zod](https://www.npmjs.com/package/zod)
- Proveedores intercambiables: Anthropic, Groq, OpenAI, Google y Ollama (`@ai-sdk/*`)
- [LangChain](https://js.langchain.com) (`@langchain/anthropic` + `@langchain/core`) como configuración de modelo **alternativa** (ver [Alternativa: LangChain](#alternativa-langchain-chatanthropic))

### Levantar proyecto

1. Clonar el `.env.template` y renombrarlo a `.env`
2. Llenar las variables de entorno (solo la API key del proveedor que vayas a usar)
3. Instalar las dependencias `npm install`
4. Probar la conexión con el modelo `npm run dev -- 0` (opcional: `npm run dev -- 0b` prueba la configuración alternativa con LangChain)
5. Ejecutar el proyecto `npm run dev`
6. Elegir en el menú de la terminal el patrón a ejecutar (o pasarlo directo: `npm run dev -- 2`). Para agregar un patrón nuevo, añadirlo al objeto `OPTIONS` en `main.ts`

> ⚠️ **Ejecutar un patrón hace llamadas reales (y de pago) al modelo.** Los laboratorios con bucles o varios agentes pueden hacer más de 10 llamadas por ejecución. El `10` necesita `RAWG_API_KEY` y el `11` una terminal interactiva.

## Los patrones en un minuto

Cada patrón en dos frases: **qué es** y **el caso del laboratorio**. La explicación completa (analogía, diagrama sencillo, paso a paso, palabras clave y código) está en su página de [`docs/patrones/`](./docs/patrones/).

### 1 · Tool use — consultar en vez de inventar
**Qué es:** el modelo puede pedir que se ejecuten funciones (herramientas) para obtener datos que no conoce.
**Caso:** un alumno pregunta cuánto cuestan juntos los cursos de TypeScript y Docker con un 20 % de descuento. Sin herramientas el modelo inventa precios; con `findCourses` consulta el catálogo y responde **30.38 USD y 36 horas**. → [Ver patrón](./docs/patrones/01-tool-use.md)

### 2 · Planning — planificar antes de actuar
**Qué es:** el modelo escribe primero una lista de pasos, resuelve cada uno por separado y al final lo integra todo.
**Caso:** recapturar a 7 villanos con 5 héroes, cada uno con su especialidad y sus horas. De un tirón se rompen reglas (horas, orden); paso a paso las restricciones sobreviven. → [Ver patrón](./docs/patrones/02-planning.md)

### 3 · Reflection — revisar el propio trabajo con una rúbrica
**Qué es:** el modelo genera un borrador, lo critica requisito por requisito y lo reescribe corrigiendo solo lo que falla.
**Caso:** un briefing de 120 palabras sobre Mirror Master con 6 requisitos. Preguntarle "¿está bien?" no mejora nada (se aprueba solo); con rúbrica y evidencia literal llega a 6–7 de 7. → [Ver patrón](./docs/patrones/03-reflection.md)

### 4 · ReAct — pensar, actuar, observar y repetir
**Qué es:** el agente investiga en un ciclo: piensa qué le falta, usa **una** herramienta, observa el resultado y decide el siguiente paso.
**Casos:** (4a) subir por la cadena de jefes hasta quien pueda aprobar 1.900.000; (4b) detectar que "Ottawa" devolvió Illinois y no Canadá; (4c) descartar a Mister Freeze (está en custodia) y encontrar a Killer Frost en el muelle 9. → [Ver patrón](./docs/patrones/04-react.md)

### 5 · Prompt chaining — eslabones con controles de código
**Qué es:** la tarea se divide en llamadas encadenadas, y entre ellas un *gate* de código verifica el resultado y dice exactamente qué falla.
**Caso:** un anuncio para X de 240–280 caracteres. El modelo no sabe contar caracteres; `text.length` sí: el gate le dice "te sobran 32" y, si no lo logra en 4 intentos, un `slice` lo garantiza. → [Ver patrón](./docs/patrones/05-prompt-chaining.md)

### 6 · Plan-and-Execute — el modelo planifica, el código ejecuta
**Qué es:** el modelo escribe de una vez la lista de herramientas que hay que llamar; el código la ejecuta sin volver a consultarlo.
**Caso:** informes de la prisión. Si se sabe de antemano qué consultar, gana por coste; si un paso depende de otro ("solo los que tengan 2+ incidentes"), planifica a ciegas y pierde frente a ReAct. → [Ver patrón](./docs/patrones/06-plan-and-execute.md)

### 7 · CodeAct — la acción es un programa
**Qué es:** en vez de pedir herramientas una a una (JSON), el modelo escribe código que se ejecuta en un *sandbox* y hace el bucle de una vez.
**Caso:** repartir 12 villanos entre 5 héroes. Con herramientas atómicas hacen falta ~30 pasos y solo hay 10; con código basta un paso. El lab también muestra por qué `node:vm` no es seguridad real. → [Ver patrón](./docs/patrones/07-code-act.md)

### 8 · Routing — clasificar y transferir
**Qué es:** un *router* decide una sola vez qué especialista atiende la petición y se retira; el especialista solo ve sus instrucciones y su herramienta.
**Caso:** la centralita de DevTalles reparte 6 llamadas entre ventas, soporte y facturación. El coste por llamada no crece aunque haya 30 departamentos. → [Ver patrón](./docs/patrones/08-routing.md)

### 9 · Orchestrator-Workers — delegar en varios e integrar
**Qué es:** un orquestador divide la petición, delega cada parte en un *worker* especializado, ve lo que vuelve y redacta una sola respuesta.
**Caso:** una llamada pide a la vez factura corregida, acceso a la cuenta y un descuento. El router resuelve 1 de 3; el orquestador, 3 de 3. → [Ver patrón](./docs/patrones/09-orchestrator-workers.md)

### 10 · Parallelization — varias tareas a la vez
**Qué es:** se planifican tareas independientes, se ejecutan todas en paralelo (`Promise.all`) y se integran los resultados.
**Caso:** "¿qué juegos salen en los próximos 90 días para Nintendo, PC, PlayStation y Xbox?" con la API real de RAWG. Cuatro búsquedas tardan lo que la más lenta; el integrador evita repetir los juegos multiplataforma. → [Ver patrón](./docs/patrones/10-parallelization.md)

### 11 · Human-in-the-loop — una persona aprueba lo importante
**Qué es:** el agente propone acciones; una regla decide cuáles necesitan firma humana y el programa se pausa para pedirla.
**Caso:** dos reembolsos. El de 17.99 USD (5 días) se ejecuta solo; el de 299 USD (180 días, fuera de plazo) se detiene y te pregunta por consola si lo apruebas. → [Ver patrón](./docs/patrones/11-human-in-the-loop.md)

## Patrones incluidos

| Opción | Patrón | Archivo | Qué demuestra | Documentación |
|:-:|--------|---------|---------------|---------------|
| `1` | Tool use | `src/patterns/01-tool-use/tool-use.ts` | Sin herramientas el modelo inventa precios; con `findCourses` consulta el catálogo real | [📄](./docs/patrones/01-tool-use.md) |
| `2` | Planning | `src/patterns/02-planning/planning.ts` | Plan → ejecución paso a paso → síntesis para no perder restricciones cruzadas | [📄](./docs/patrones/02-planning.md) |
| `3` | Reflection | `src/patterns/03-reflection/reflection.ts` | Sin reflexión vs reflexión ingenua vs reflexión con rúbrica, con juez programático | [📄](./docs/patrones/03-reflection.md) |
| `4a` | ReAct — organigrama | `src/patterns/04-reAct/reAct-loop.ts` | Subir por la cadena de mando: la longitud solo se conoce recorriéndola | [📄](./docs/patrones/04-react.md#4a--cadena-de-aprobación-organigrama) |
| `4b` | ReAct — clima en Ottawa | `src/patterns/04-reAct/reAct-tarea.ts` | Resultado válido pero equivocado: observar, desambiguar y corregir (API real Open-Meteo) | [📄](./docs/patrones/04-react.md#4b--clima-en-ottawa-api-real-desambiguación) |
| `4c` | ReAct — detective | `src/patterns/04-reAct/reAct-detective.ts` | Pensamiento → acción → observación para descartar la hipótesis obvia | [📄](./docs/patrones/04-react.md#4c--detective-descartar-hipótesis) |
| `5` | Prompt chaining | `src/patterns/05-prompt-chaining/prompt-chaining.ts` | Gate de código + reintentos acotados + fallback para un anuncio de ≤ 280 caracteres | [📄](./docs/patrones/05-prompt-chaining.md) |
| `6` | Plan-and-Execute | `src/patterns/06-plan-and-execute/plan-execute.ts` | Plan completo en una llamada, ejecución por código; cuándo gana y cuándo pierde frente a ReAct | [📄](./docs/patrones/06-plan-and-execute.md) |
| `7` | CodeAct | `src/patterns/07-code-act/code-act.ts` | La acción es código ejecutable (`node:vm`) en vez de JSON: un paso donde las tools atómicas no alcanzan | [📄](./docs/patrones/07-code-act.md) |
| `8` | Routing | `src/patterns/08-routing/multi-routing.ts` | Centralita: un clasificador decide una vez a qué departamento (con tools disjuntas) va la llamada | [📄](./docs/patrones/08-routing.md) |
| `9` | Orchestrator-Workers | `src/patterns/09-orchestrator/orchestrator.ts` | Una llamada que necesita tres departamentos: el router resuelve 1 de 3, el orquestador delega y mantiene el control | [📄](./docs/patrones/09-orchestrator-workers.md) |
| `10` | Parallelization | `src/patterns/10-parallelization/parallelization.ts` | Planificar → fan-out de workers en paralelo → integrar (API real RAWG, requiere `RAWG_API_KEY`) | [📄](./docs/patrones/10-parallelization.md) |
| `11` | Human-in-the-loop | `src/patterns/11-human-loop/human-loop.ts` | Gate condicional: la misma tool de reembolso se ejecuta sola o pide aprobación humana por consola (interactivo) | [📄](./docs/patrones/11-human-in-the-loop.md) |
| `0` | Verificar conexión | `src/actions/get-message-model.ts` | Comprueba que la API key y el modelo funcionan | [📄](./docs/02-helpers-y-utilidades.md#actionsget-message-modelts--verificación-de-conexión) |

¿Cuál usar? → [Comparativa y árbol de decisión](./docs/07-comparativa-de-patrones.md)

## Cómo funciona

```mermaid
flowchart LR
    U(["Alumno"]) -->|"npm run dev -- n"| M["src/main.ts<br/>menú OPTIONS"]
    M -->|"import() dinámico"| P["src/patterns/NN/*.ts<br/>xxxMain()"]
    P --> A["Variante SIN patrón"]
    P --> B["Variante CON patrón"]
    A --> G["generateText (ai v7)"]
    B --> G
    G --> MOD["model<br/>helpers/selected-model.ts"]
    MOD --> API[("API del modelo")]
    G -->|"onStepEnd"| T["createTracer<br/>steps · tokens"]
    T --> C["console.table<br/>COMPARATIVA"]
```

Más detalle en [Arquitectura](./docs/01-arquitectura.md).

## Estructura del proyecto

```
agentic-patterns/
├── docs/                          ← documentación (Markdown + index.html)
│   ├── 00…08-*.md                 ← visión general, arquitectura, guía, comparativa, glosario
│   └── patrones/                  ← una página por patrón (01 … 11)
└── src/
    ├── main.ts                    ← menú interactivo (OPTIONS)
    ├── actions/
    │   ├── get-message-model.ts   ← verificación de conexión (AI SDK, opción 0)
    │   └── get-message-langchain.ts ← verificación de conexión (LangChain, opción 0b)
    ├── helpers/
    │   ├── index.ts               ← barrel de helpers
    │   ├── selected-model.ts      ← único lugar donde se elige el modelo (AI SDK)
    │   ├── selected-model-langchain.ts ← modelo alternativo con LangChain (fuera del barrel)
    │   ├── create-tracer.ts       ← traza de pasos y conteo de tokens
    │   └── string-colors.ts       ← 'texto'.green / .yellow / .blue …
    └── patterns/
        ├── 01-tool-use/
        ├── 02-planning/
        ├── 03-reflection/
        ├── 04-reAct/              ← reAct-loop · reAct-tarea · reAct-detective
        ├── 05-prompt-chaining/
        ├── 06-plan-and-execute/
        ├── 07-code-act/
        ├── 08-routing/
        ├── 09-orchestrator/
        ├── 10-parallelization/
        └── 11-human-loop/
```

## Scripts

| Comando | Qué hace |
|---------|----------|
| `npm run dev` | Ejecuta `src/main.ts` con `tsx` cargando `.env` |
| `npm run dev -- <opción>` | Ejecuta directamente una opción del menú |
| `npm run watch` | Igual que `dev`, recargando al guardar |
| `npm run build` | Compila con `tsc` a `dist/` (verificación de tipos) |
| `npm start` | Ejecuta `dist/main.js` |
| `node docs/generar-index.mjs` | Regenera `docs/index.html` tras editar los `.md` de `docs/` |

## Cambiar de proveedor / modelo

Todo el código importa `model` desde `src/helpers/index.js`. Para cambiar de proveedor, en `src/helpers/selected-model.ts` descomenta el `import` y el `export const model` del proveedor deseado (y comenta el activo). Actualmente está activo **Anthropic** (`claude-haiku-4-5`).

| Proveedor | Paquete | Variable de entorno |
|-----------|---------|---------------------|
| Anthropic | `@ai-sdk/anthropic` | `ANTHROPIC_API_KEY` |
| Groq | `@ai-sdk/groq` | `GROQ_API_KEY` |
| OpenAI | `@ai-sdk/openai` | `OPENAI_API_KEY` |
| Google | `@ai-sdk/google` | `GOOGLE_GENERATIVE_AI_API_KEY` |
| Ollama (local) | `ollama-ai-provider-v2` | — (requiere `ollama serve`) |

### Alternativa: LangChain (`ChatAnthropic`)

Además de la configuración principal (AI SDK), el proyecto incluye una **segunda configuración de modelo, independiente**, basada en [LangChain](https://js.langchain.com). Sirve para probar otro modelo (o la API de LangChain) **sin tocar** `selected-model.ts`.

| | Configuración principal | Alternativa LangChain |
|---|---|---|
| Archivo | `src/helpers/selected-model.ts` | `src/helpers/selected-model-langchain.ts` |
| Librería | `ai` + `@ai-sdk/anthropic` | `@langchain/anthropic` + `@langchain/core` |
| Export | `model` | `langchainModel` |
| Modelo | `claude-haiku-4-5` | `claude-sonnet-5-5` |
| Cómo se llama | `generateText({ model, ... })` | `await langchainModel.invoke('...')` |
| Importar desde | `helpers/index.js` (barrel) | `helpers/selected-model-langchain.js` (ruta directa) |
| Prueba de conexión | `npm run dev -- 0` | `npm run dev -- 0b` |
| La usan los patrones | ✅ Sí | ❌ No |

**Instalación** (ya incluida en `package.json`, basta `npm install`):

```bash
npm i @langchain/anthropic @langchain/core
```

**Configuración** (`src/helpers/selected-model-langchain.ts`):

```ts
import { ChatAnthropic } from '@langchain/anthropic';

// Usa la misma variable de entorno ANTHROPIC_API_KEY del .env
export const langchainModel = new ChatAnthropic({
  model: 'claude-sonnet-5-5',
});
```

Para probar otro modelo, cambia el valor de `model` y ejecuta `npm run dev -- 0b`.

**Uso en código:**

```ts
import { langchainModel } from '../helpers/selected-model-langchain.js';

const respuesta = await langchainModel.invoke('Hola');
console.log(respuesta.text);            // texto de la respuesta
console.log(respuesta.usage_metadata);  // { input_tokens, output_tokens, total_tokens }
```

**Prueba de conexión** (`src/actions/get-message-langchain.ts`, opción `0b` del menú): pide `"OK, todo listo!"` e imprime la respuesta y una tabla con `modelo`, `inputTokens`, `outputTokens` y `totalTokens`. Si falla, muestra el error y una pista sobre `ANTHROPIC_API_KEY`.

**A tener en cuenta:**

- **Los patrones no la usan.** Un `ChatAnthropic` de LangChain no es un modelo del AI SDK: no se puede pasar a `generateText`, ni usar con `createTracer` u `onStepEnd`. Todos los laboratorios siguen con `model` de `selected-model.ts`.
- **No está en el barrel `helpers/index.ts`, y es a propósito.** `ChatAnthropic` se crea al importar el archivo y falla si falta `ANTHROPIC_API_KEY`; si estuviera en el barrel, rompería todos los patrones para quien use Groq, OpenAI, etc. Por eso el menú la carga con `import()` dinámico solo al elegir `0b`.
- **No añadas `temperature`.** La API rechazó `temperature: 0` con el error `temperature: Extra inputs are not permitted` (visto con `claude-sonnet-4-5`).
- **Los modelos se retiran.** `claude-sonnet-4-5` se retiró el 30/11/2026 y devuelve `404 not_found_error`. Si ves ese error, actualiza el identificador del modelo.

Variable opcional: `AI_MAX_CHARS` (por defecto `150`) controla cuántos caracteres muestra la traza por línea.

Guía completa: [docs/03-guia-de-uso.md](./docs/03-guia-de-uso.md).

## Publicar la documentación (GitHub Pages)

El workflow [`.github/workflows/docs.yml`](./.github/workflows/docs.yml) regenera `docs/index.html` a partir de los `.md` y lo publica en GitHub Pages en cada push a `main` que modifique `docs/`.

1. En el repositorio: **Settings → Pages → Build and deployment → Source: _GitHub Actions_** (solo una vez; requiere permisos de administrador).
2. Haz push a `main`, o ejecútalo a mano desde **Actions → "Documentación (GitHub Pages)" → Run workflow**.
3. La URL aparece en el resumen del workflow y en **Settings → Pages**: `https://<usuario-u-organización>.github.io/agentic-patterns/`.

> Si trabajas en un fork propio, la URL será la de tu usuario.

## Actualizar dependencias (Opcional)

Para actualizar todas las dependencias a las últimas versiones permitidas por package.json, ejecuta:

```bash
npm update
```

Si quieres actualizar una dependencia específica a la última versión (mayor, menor, o patch), usa:

```bash
npm install nombre-del-paquete@latest
```

Para revisar si hay actualizaciones disponibles y ver sugerencias:

```bash
npm outdated
```

**Nota:** Si quieres actualizar todas las dependencias a la última versión disponible (rompiendo potencialmente cambios mayores), puedes usar herramientas como [`npm-check-updates`](https://www.npmjs.com/package/npm-check-updates):

```bash
npx npm-check-updates -u
npm install
```

Esto modificará tu `package.json` con las versiones más recientes.
