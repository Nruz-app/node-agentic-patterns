# 07 · Comparativa de patrones

[← 11 Human-in-the-loop](./patrones/11-human-in-the-loop.md) · [Índice](./README.md) · [Siguiente: Glosario →](./08-glosario.md)

## Tabla comparativa

| Patrón | Llamadas al modelo | ¿Usa herramientas? | ¿Se adapta a lo observado? | Coste relativo | Qué garantiza / compra |
|--------|--------------------|:-:|:-:|:-:|------------------------|
| [01 Tool use](./patrones/01-tool-use.md) | 2–3 | ✅ | Poco | 💲 | Datos reales en vez de inventados |
| [02 Planning](./patrones/02-planning.md) | 1 + N + 1 | ❌ | ❌ (plan fijo) | 💲💲💲 | Que las restricciones sobrevivan |
| [03 Reflection](./patrones/03-reflection.md) | 1 + 2×iteraciones | ❌ | Sobre su propia salida | 💲💲 | Mejora real **si hay rúbrica** |
| [04 ReAct](./patrones/04-react.md) | 1 por paso | ✅ | ✅✅ | 💲💲 | Cambiar de rumbo tras cada observación |
| [05 Prompt chaining](./patrones/05-prompt-chaining.md) | 1 + reintentos | ❌ | Vía gates de código | 💲–💲💲 | **Garantía** de restricciones verificables |
| [06 Plan-and-Execute](./patrones/06-plan-and-execute.md) | 2 | ✅ (por código) | ❌ | 💲 | Pocas llamadas en tareas predecibles |
| [07 CodeAct](./patrones/07-code-act.md) | 1–3 | ✅ (código en sandbox) | Vía `failedChecks` | 💲 | Iterar sobre muchos datos en un paso |
| [08 Routing](./patrones/08-routing.md) | 1 (clasificar) + especialista | ✅ (1 por especialista) | ❌ | 💲 | Coste por llamada que no crece con los dominios |
| [09 Orchestrator-Workers](./patrones/09-orchestrator-workers.md) | 1 bucle + 1 por worker | ✅ (workers como tools) | ✅ | 💲💲💲 | Resolver peticiones que necesitan varios especialistas |
| [10 Parallelization](./patrones/10-parallelization.md) | 1 + N (a la vez) + 1 | ✅ | ❌ (plan fijo) | 💲💲 | **Latencia**: N tareas tardan lo que la más lenta |
| [11 Human-in-the-loop](./patrones/11-human-in-the-loop.md) | +1 por cada aprobación | ✅ | Según la persona | 💲 + tiempo humano | Que lo irreversible lo autorice una persona |

## ¿Quién decide qué?

| Patrón | ¿Quién decide el siguiente paso? | ¿Quién ejecuta? | ¿Quién verifica? |
|--------|----------------------------------|-----------------|------------------|
| Tool use | Modelo | SDK (tools) | — |
| Planning | Modelo (plan previo) | Modelo | — |
| Reflection | Bucle de código | Modelo | Modelo (crítico) + juez de código |
| ReAct | Modelo, tras cada observación | SDK (tools) | Modelo (condición de cierre) |
| Prompt chaining | Código (secuencia fija) | Modelo | **Código** (gate) |
| Plan-and-Execute | Modelo (plan previo) | **Código** | — |
| CodeAct | Modelo (escribe el programa) | **Intérprete** (sandbox) | Código (`auditPlan` dentro de la tool) |
| Routing | Router (una sola vez) | Especialista | Código (`auditCalls`) |
| Orchestrator-Workers | Orquestador, tras ver cada resultado | Workers (otros agentes) | Código (`auditAnswer`) |
| Parallelization | Planificador (al principio) | Workers **en paralelo** | Integrador (deduplica) |
| Human-in-the-loop | Modelo propone · **código** decide si pausar | SDK, tras la aprobación | **Persona** |

## Árbol de decisión

```mermaid
flowchart TD
    S(["Tengo una tarea para un LLM"]) --> Q1{"¿Necesita datos que<br/>el modelo no tiene?"}
    Q1 -->|No| Q4
    Q1 -->|Sí| Q2{"¿Cada consulta depende<br/>de lo que devolvió la anterior?"}
    Q2 -->|"No: una o varias consultas independientes"| Q3{"¿Son muchas y<br/>se conocen de antemano?"}
    Q3 -->|No| TU["01 · Tool use"]
    Q3 -->|Sí| PE["06 · Plan-and-Execute"]
    Q2 -->|"Sí: el camino se descubre"| RA["04 · ReAct"]
    Q4{"¿Hay muchas restricciones<br/>cruzadas que se pierden?"} -->|Sí| PL["02 · Planning"]
    Q4 -->|No| Q5{"¿Hay requisitos que el CÓDIGO<br/>puede verificar?"}
    Q5 -->|Sí| PC["05 · Prompt chaining<br/>(gate + reintentos + fallback)"]
    Q5 -->|No| Q6{"¿Hay criterios de calidad<br/>explícitos (rúbrica)?"}
    Q6 -->|Sí| RF["03 · Reflection con rúbrica"]
    Q6 -->|No| ONE["Una sola llamada basta<br/>(ningún patrón compra nada)"]
```

### ¿Y si la tarea tiene varias partes o varios especialistas?

```mermaid
flowchart TD
    S(["Petición"]) --> Q1{"¿Hay que repetir la misma acción<br/>sobre muchos datos?"}
    Q1 -->|Sí| CA["07 · CodeAct<br/>(con sandbox real)"]
    Q1 -->|No| Q2{"¿Cada petición la resuelve<br/>UN especialista?"}
    Q2 -->|Sí| RO["08 · Routing"]
    Q2 -->|"No: necesita varios"| Q3{"¿Las partes son independientes<br/>y se conocen al principio?"}
    Q3 -->|Sí| PA["10 · Parallelization"]
    Q3 -->|"No: hay que verlas sobre la marcha"| OW["09 · Orchestrator-Workers"]
    CA --> Q4
    RO --> Q4
    PA --> Q4
    OW --> Q4
    Q4{"¿Alguna acción es irreversible<br/>o cara?"} -->|Sí| HL["+ 11 · Human-in-the-loop<br/>(gate condicional)"]
    Q4 -->|No| FIN(["Listo"])
```

## Lecciones transversales

1. **Ningún patrón es gratis.** Todos cuestan llamadas y tokens. La `console.table` de cada lab lo hace visible.
2. **Si el código puede verificarlo, que lo verifique el código.** (Juez programático, gate de longitud.)
3. **Todo bucle necesita un techo** (`stopWhen`, `MAX_ITERATIONS`, `MAX_RETRIES`) **y una salida determinista** (fallback).
4. **Un modelo que se evalúa sin criterios se aprueba.** La rúbrica (o un evaluador separado) es lo que hace útil la reflexión.
5. **Observar solo sirve si puedes cambiar la siguiente acción.** Esa es la esencia de ReAct.
6. **Adaptabilidad vs. coste:** ReAct se adapta y es caro; Plan-and-Execute es barato y ciego. Elige según si los pasos dependen unos de otros.
7. **Los patrones se combinan:** Plan-and-Execute con re-planificación, ReAct con un gate final, Reflection con juez de código…
8. **Mover el trabajo fuera del modelo abarata:** el código ejecuta el plan (06), el intérprete hace el bucle (07), el código verifica (05).
9. **Router o orquestador:** si la petición cabe en un especialista, un router basta; si necesita varios, hace falta alguien que mantenga el control.
10. **La paralelización compra latencia, no inteligencia:** los workers no se ven entre sí, por eso la integración no es opcional.
11. **La pregunta de HITL no es cómo pausar, sino cuándo.** Pausar en todo convierte a la persona en el cuello de botella.

## Combinaciones habituales

```mermaid
flowchart LR
    TU["Tool use"] --> RA["ReAct"]
    TU --> PE["Plan-and-Execute"]
    PE -->|"re-planificar"| RA
    RA -->|"validar la salida"| PC["Prompt chaining<br/>(gate)"]
    RF["Reflection"] -->|"separar roles"| EO["Evaluator-Optimizer"]
    PC -->|"criterio por código"| RF
    TU -->|"muchos datos"| CA["CodeAct"]
    RO["Routing"] -->|"petición compuesta"| OW["Orchestrator-Workers"]
    PE -->|"pasos independientes"| PA["Parallelization"]
    OW --> HL["Human-in-the-loop<br/>(capa de aprobación)"]
    RA --> HL
```
