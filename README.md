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

### Levantar proyecto

1. Clonar el `.env.template` y renombrarlo a `.env`
2. Llenar las variables de entorno (solo la API key del proveedor que vayas a usar)
3. Instalar las dependencias `npm install`
4. Probar la conexión con el modelo `npm run dev -- 0`
5. Ejecutar el proyecto `npm run dev`
6. Elegir en el menú de la terminal el patrón a ejecutar (o pasarlo directo: `npm run dev -- 2`). Para agregar un patrón nuevo, añadirlo al objeto `OPTIONS` en `main.ts`

> ⚠️ **Ejecutar un patrón hace llamadas reales (y de pago) al modelo.** Los laboratorios con bucles pueden hacer más de 10 llamadas por ejecución.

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
└── src/
    ├── main.ts                    ← menú interactivo (OPTIONS)
    ├── actions/
    │   └── get-message-model.ts   ← verificación de conexión
    ├── helpers/
    │   ├── index.ts               ← barrel de helpers
    │   ├── selected-model.ts      ← único lugar donde se elige el modelo
    │   ├── create-tracer.ts       ← traza de pasos y conteo de tokens
    │   └── string-colors.ts       ← 'texto'.green / .yellow / .blue …
    └── patterns/
        ├── 01-tool-use/
        ├── 02-planning/
        ├── 03-reflection/
        ├── 04-reAct/              ← reAct-loop · reAct-tarea · reAct-detective
        ├── 05-prompt-chaining/
        └── 06-plan-and-execute/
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
