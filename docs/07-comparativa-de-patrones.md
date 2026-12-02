# 07 · Comparativa de patrones

[← 06 Plan-and-Execute](./patrones/06-plan-and-execute.md) · [Índice](./README.md) · [Siguiente: Glosario →](./08-glosario.md)

## Tabla comparativa

| Patrón | Llamadas al modelo | ¿Usa herramientas? | ¿Se adapta a lo observado? | Coste relativo | Qué garantiza / compra |
|--------|--------------------|:-:|:-:|:-:|------------------------|
| [01 Tool use](./patrones/01-tool-use.md) | 2–3 | ✅ | Poco | 💲 | Datos reales en vez de inventados |
| [02 Planning](./patrones/02-planning.md) | 1 + N + 1 | ❌ | ❌ (plan fijo) | 💲💲💲 | Que las restricciones sobrevivan |
| [03 Reflection](./patrones/03-reflection.md) | 1 + 2×iteraciones | ❌ | Sobre su propia salida | 💲💲 | Mejora real **si hay rúbrica** |
| [04 ReAct](./patrones/04-react.md) | 1 por paso | ✅ | ✅✅ | 💲💲 | Cambiar de rumbo tras cada observación |
| [05 Prompt chaining](./patrones/05-prompt-chaining.md) | 1 + reintentos | ❌ | Vía gates de código | 💲–💲💲 | **Garantía** de restricciones verificables |
| [06 Plan-and-Execute](./patrones/06-plan-and-execute.md) | 2 | ✅ (por código) | ❌ | 💲 | Pocas llamadas en tareas predecibles |

## ¿Quién decide qué?

| Patrón | ¿Quién decide el siguiente paso? | ¿Quién ejecuta? | ¿Quién verifica? |
|--------|----------------------------------|-----------------|------------------|
| Tool use | Modelo | SDK (tools) | — |
| Planning | Modelo (plan previo) | Modelo | — |
| Reflection | Bucle de código | Modelo | Modelo (crítico) + juez de código |
| ReAct | Modelo, tras cada observación | SDK (tools) | Modelo (condición de cierre) |
| Prompt chaining | Código (secuencia fija) | Modelo | **Código** (gate) |
| Plan-and-Execute | Modelo (plan previo) | **Código** | — |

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

## Lecciones transversales

1. **Ningún patrón es gratis.** Todos cuestan llamadas y tokens. La `console.table` de cada lab lo hace visible.
2. **Si el código puede verificarlo, que lo verifique el código.** (Juez programático, gate de longitud.)
3. **Todo bucle necesita un techo** (`stopWhen`, `MAX_ITERATIONS`, `MAX_RETRIES`) **y una salida determinista** (fallback).
4. **Un modelo que se evalúa sin criterios se aprueba.** La rúbrica (o un evaluador separado) es lo que hace útil la reflexión.
5. **Observar solo sirve si puedes cambiar la siguiente acción.** Esa es la esencia de ReAct.
6. **Adaptabilidad vs. coste:** ReAct se adapta y es caro; Plan-and-Execute es barato y ciego. Elige según si los pasos dependen unos de otros.
7. **Los patrones se combinan:** Plan-and-Execute con re-planificación, ReAct con un gate final, Reflection con juez de código…

## Combinaciones habituales

```mermaid
flowchart LR
    TU["Tool use"] --> RA["ReAct"]
    TU --> PE["Plan-and-Execute"]
    PE -->|"re-planificar"| RA
    RA -->|"validar la salida"| PC["Prompt chaining<br/>(gate)"]
    RF["Reflection"] -->|"separar roles"| EO["Evaluator-Optimizer"]
    PC -->|"criterio por código"| RF
```
