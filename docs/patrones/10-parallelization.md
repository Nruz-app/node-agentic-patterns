# Patrón 10 · Parallelization (paralelización)

[← 09 Orchestrator-Workers](./09-orchestrator-workers.md) · [Índice](../README.md) · [Siguiente: 11 Human-in-the-loop →](./11-human-in-the-loop.md)

| | |
|---|---|
| **Archivo** | `src/patterns/10-parallelization/parallelization.ts` |
| **Menú** | `10` → `parallelizationMain()` |
| **Variantes** | A) un solo agente (en serie) · B) planificar → workers en paralelo → integrar |
| **Juez programático** | No: se compara la **latencia** (`ms`, `workersMs`), los pasos y los tokens |
| **Requisito** | `RAWG_API_KEY` en `.env` (gratuita en [rawg.io/apidocs](https://rawg.io/apidocs)). Hace llamadas reales a la API de RAWG |

## 1. ¿Qué es el patrón Parallelization?

Parallelization permite que un sistema de IA haga **varias investigaciones independientes al mismo tiempo**. Funciona en tres fases, cada una con un responsable claro:

1. **Planificar:** un agente lee la petición y devuelve una lista de tareas **independientes** (salida estructurada).
2. **Ejecutar en paralelo (fan-out):** un *worker* por tarea, **todos a la vez** (`Promise.all`).
3. **Integrar (fan-in):** un agente recibe todos los hallazgos y redacta una única respuesta.

> **En una línea:** repartir en tareas independientes → hacerlas a la vez → juntar los resultados.

## 2. Una analogía

Preparar una cena con **cuatro cocineros**: uno hace la ensalada, otro la carne, otro el postre y otro la bebida, al mismo tiempo. La cena tarda lo que tarda el plato más lento, no la suma de los cuatro. Pero alguien tiene que **emplatar** al final, y si dos cocineros hicieron la misma salsa, el que emplata debe ponerla una sola vez.

## 3. ¿Qué problema resuelve?

- **Sin el patrón:** un solo agente consulta las plataformas **una detrás de otra**: el tiempo total es la **suma** de todas las consultas.
- **Con el patrón:** cuatro investigaciones tardan lo que tarda **la más lenta**. Lo que compra es **latencia**.
- **El coste oculto:** los workers **no se ven entre sí**. Un juego multiplataforma aparece en varias ramas y nadie puede evitarlo desde dentro. Por eso la fase de **integración no es opcional**.

## 4. Diagrama sencillo

```mermaid
flowchart LR
    P["Petición"] --> PL["Planificar<br/>4 tareas"]
    PL --> W1["Worker<br/>Nintendo"]
    PL --> W2["Worker<br/>PC"]
    PL --> W3["Worker<br/>PlayStation"]
    PL --> W4["Worker<br/>Xbox"]
    W1 --> I["Integrar<br/>sin duplicados"]
    W2 --> I
    W3 --> I
    W4 --> I
```

## 5. Caso práctico del laboratorio

**La situación:** un lector de una newsletter pregunta:

> *"Quiero saber en los próximos 90 días, qué juegos vienen para Nintendo, PC, PlayStation y XBOX"*

Hay una única herramienta, `searchUpcomingGames({ platform, days, limit })`, que llama a la **API real de RAWG** y devuelve los lanzamientos ordenados por expectación (`hype`).

**Paso a paso con Parallelization:**

1. **Planificar:** `planResearch` devuelve 4 tareas, cada una con un `topic` corto ("PlayStation") y un `assignment` **autocontenido** ("Busca los juegos que salen en PlayStation en los próximos 90 días…").
2. **Fan-out:** `Promise.all` arranca 4 workers a la vez. Cada uno tiene la herramienta de búsqueda y devuelve una lista breve: título, fecha y por qué importa.
3. **Fan-in:** `integrateFindings` recibe los 4 resultados y escribe un repaso de máximo 200 palabras. Si un juego aparece en varias plataformas, lo menciona **una sola vez** con todas sus plataformas.
4. **Comparativa:** la tabla muestra `ms` (tiempo total), `workersMs` (solo la fase paralela), `workers`, `steps` y `totalTokens`.

## 6. Los casos: sin patrón vs con patrón

| Variante | Qué hace | Resultado típico | Por qué |
|----------|----------|------------------|---------|
| **A) Un solo agente** | Un bucle con la tool (`stopWhen(8)`) que consulta plataforma por plataforma y redacta | Correcto, pero **más lento** | Las consultas van en serie dentro de un solo agente |
| **B) Plan + paralelo + integración** | 1 planificador + 4 workers con `Promise.all` + 1 integrador | Misma información en **menos tiempo** de investigación; más llamadas y tokens en total | Las 4 investigaciones ocurren a la vez |

> ⚠️ Los resultados cambian en cada ejecución (son datos reales de RAWG). Si falta `RAWG_API_KEY`, el lab se detiene con *"Falta RAWG_API_KEY"* sin llamar al modelo.

---

## En detalle

### La herramienta: `searchUpcomingGames`

| Entrada | Tipo | Valor por defecto |
|---------|------|-------------------|
| `platform` | `z.enum(['pc', 'playstation', 'xbox', 'nintendo'])` | — |
| `days` | número 1–365 | 90 |
| `limit` | número 3–20 | 10 |

Por dentro hace un `fetch` a `https://api.rawg.io/api/games` con la ventana de fechas `hoy … hoy + days`, la plataforma padre (`PLATFORMS`: pc 1, playstation 2, xbox 3, nintendo 7) y `ordering: '-added'` (más esperados primero). Devuelve `{ platform, games: [{ title, released, hype }] }` o `{ error }`.

### El plan: tareas autocontenidas

```ts
const planSchema = z.object({
  tasks: z.array(z.object({
    topic: z.string().describe('Nombre corto, ej: "PlayStation"'),
    assignment: z.string().describe(
      'Encargo completo y autocontenido para un investigador que no conoce la petición original '
    ),
  })).min(1).max(8).describe('Investigaciones independientes entre sí '),
});
```

El worker **no ve** la petición original ni a los demás workers: todo lo que necesita tiene que ir en su `assignment`.

### Secuencia de la variante B

```mermaid
sequenceDiagram
    autonumber
    participant C as Código
    participant P as Planificador
    participant W as 4 Workers
    participant I as Integrador

    C->>P: RESEARCH_REQUEST · Output.object(planSchema)
    P-->>C: tasks[4] { topic, assignment }
    par Promise.all
        C->>W: worker Nintendo
        C->>W: worker PC
        C->>W: worker PlayStation
        C->>W: worker Xbox
    end
    W-->>C: findings[4]
    C->>I: petición + hallazgos por tema
    I-->>C: Repaso integrado (máx. 200 palabras)
```

### Paralelización vs orquestador

| | Orchestrator-Workers (09) | Parallelization (10) |
|---|---|---|
| ¿Quién decide las subtareas? | El orquestador, sobre la marcha | Un planificador, **al principio** |
| ¿Cómo se ejecutan? | El orquestador las va llamando (pueden ser en serie) | Todas a la vez con `Promise.all` |
| ¿Se adapta a resultados intermedios? | Sí | No: el plan está cerrado |
| Lo que compra | Cubrir peticiones compuestas | **Latencia** |

---

## 7. Palabras clave del patrón

### Conceptos

| Término | Qué significa | Dónde está en el código |
|---------|---------------|-------------------------|
| **Tareas independientes** | Subtareas que no necesitan el resultado de otra | `planSchema.tasks` |
| **Fan-out** | Lanzar varios workers a la vez | `Promise.all(tasks.map(...))` |
| **Fan-in / integración** | Juntar los resultados de todos los workers en una respuesta | `integrateFindings()` |
| **Encargo autocontenido** | La tarea lleva todo el contexto que el worker necesita | `assignment` |
| **Worker** | Sub-agente con la herramienta y un encargo | `runWorker(assignment)` |
| **Latencia** | Tiempo de espera; en paralelo es el del worker más lento | `ms`, `workersMs` |
| **Duplicados entre ramas** | Un mismo dato aparece en varios workers porque no se ven entre sí | Juegos multiplataforma |
| **API real** | Datos externos que cambian en cada ejecución | RAWG + `RAWG_API_KEY` |

### Frases clave que guían al modelo

| Frase (literal del código) | Dónde | Qué consigue |
|----------------------------|-------|--------------|
| *"Eres un planificador. No investigues."* | `instructions` del planificador | Separa planificar de ejecutar |
| *"Descompón la petición en investigaciones independientes que puedan hacerse a la vez, una por tema."* | `instructions` del planificador | Tareas paralelizables |
| *"No incluyas temas que no se mencionan"* | `instructions` del planificador | Evita trabajo extra |
| *"Encargo completo y autocontenido para un investigador que no conoce la petición original"* | `.describe()` de `assignment` | El worker tiene todo el contexto |
| *"Copia títulos y fechas literalmente."* | `instructions` del worker | Evita que deforme los datos de la API |
| *"Si un juego aparece en varios temas, menciónalo UNA sola vez indicando todas sus plataformas."* | `instructions` del integrador | Resuelve los duplicados entre ramas |
| *"Úsala antes de responder: no inventes títulos ni fechas."* | `description` de `searchUpcomingGames` | Datos reales, no inventados |

## 8. En código (AI SDK v7)

```ts
const tasks = await planResearch(tracer);                 // 1 · plan (Output.object)

const findings = await Promise.all(                        // 2 · fan-out
  tasks.map(async (task) => ({
    topic: task.topic,
    findings: await runWorker(task.assignment, tracer),    // generateText + searchUpcomingGames
  }))
);

const report = await integrateFindings(findings, tracer);  // 3 · fan-in
```

## 9. Cuándo usarlo

| ✅ Úsalo cuando | ❌ No hace falta cuando |
|-----------------|-------------------------|
| Las subtareas son independientes entre sí | Una subtarea necesita el resultado de otra → [ReAct](./04-react.md) / [Orchestrator-Workers](./09-orchestrator-workers.md) |
| Importa la latencia (respuesta rápida) | Importa sobre todo el coste en tokens |
| Las subtareas se conocen al principio | Solo hay una o dos consultas rápidas |

## 10. Ejercicios propuestos

1. Ejecuta el lab dos veces y compara `ms` y `workersMs` entre A y B.
2. Quita la frase *"menciónalo UNA sola vez"* del integrador y busca juegos repetidos.
3. Cambia `Promise.all` por un `for…of` con `await` y mide cuánto sube `workersMs`.
4. Añade una plataforma más a la petición (p. ej. móvil) y comprueba si el planificador crea una tarea nueva.
