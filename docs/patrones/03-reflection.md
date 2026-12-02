# Patrón 03 · Reflection (reflexión)

[← 02 Planning](./02-planning.md) · [Índice](../README.md) · [Siguiente: 04 ReAct →](./04-react.md)

| | |
|---|---|
| **Archivo** | `src/patterns/03-reflection/reflection.ts` |
| **Menú** | `3` → `reflectionMain()` |
| **Variantes** | A) sin reflexión · B) reflexión ingenua · C) reflexión con rúbrica |
| **Juez programático** | ✅ `auditBriefing(text)` — 7 verificaciones |

## 1. ¿Qué es?

El modelo **evalúa su propia salida y la refina** en un bucle: generar → criticar → reescribir → criticar…

> *"La trampa del patrón: un modelo que se auto-evalúa SIN criterios tiende a aprobarse."*

Este laboratorio lo demuestra en tres rondas, y usa un **juez programático** que dice la verdad aunque el modelo se haya dado el visto bueno.

## 2. La tarea

### Expediente (`VILLAIN_DOSSIER`)

```
EXPEDIENTE: Mirror Master
  Nombre real: Evan McCulloch
  Poder: viaja por la dimensión espejo; puede extraer a otros de sus celdas
  Debilidad: los espejos requieren superficie reflectante intacta
  Última ubicación: distrito industrial, almacén 7
  Cómplices conocidos: Killgrave
  Recompensa: 250.000 USD
```

### Encargo

Redactar un **briefing operativo de máximo 120 palabras** que cumpla 6 requisitos obligatorios (`REQUIREMENTS`):

1. Menciona el nombre real del villano
2. Indica una contramedida concreta basada en su debilidad
3. Especifica la última ubicación conocida
4. Nombra a sus cómplices
5. Incluye el monto exacto de la recompensa
6. Termina con una nueva línea que empiece por `RIESGO:` (sin negritas, viñetas, markdown ni espacios delante)

## 3. El juez programático: `auditBriefing`

Determinista, sin modelo. Es la **fuente de verdad** del laboratorio.

| # | Check | Cómo se verifica |
|:-:|-------|------------------|
| 1 | Nombre real | `lower.includes('mcculloch')` |
| 2 | Contramedida | `/espejo\|reflectante\|superficie/` |
| 3 | Ubicación | `/almac[eé]n\s*7\|distrito industrial/` |
| 4 | Cómplices | `lower.includes('killgrave')` |
| 5 | Recompensa | `/250[.,]?000/` |
| 6 | Línea `RIESGO:` | `/^RIESGO:/m` (inicio de **línea**, sin `**` ni `-` delante) |
| 7 | ≤ 120 palabras | `text.trim().split(/\s+/).length <= 120` |

`printAudit` imprime `✓`/`✗` por check y devuelve el número de aciertos (`score`, de 0 a 7).

> El requisito 6 es el más difícil para el modelo: tiende a escribir `**RIESGO:**` o `- RIESGO:` (markdown), que **no** pasa la regex `^RIESGO:`.

## 4. Las tres variantes

### A) Sin reflexión

```mermaid
flowchart LR
    T["TASK"] --> G["generateText"] --> D["briefing"] --> J["auditBriefing → score"]
```

### B) Reflexión ingenua (sin criterios)

```mermaid
sequenceDiagram
    autonumber
    participant C as Código
    participant LLM as Modelo
    participant J as auditBriefing

    C->>LLM: TASK
    LLM-->>C: draft
    C->>LLM: "TEXTO: draft"  Output.object(naiveVerdictSchema)
    Note right of LLM: Sin rúbrica, sin requisitos,<br/>sin instrucciones
    LLM-->>C: { isGoodEnough: true, comment: "Está bien" }
    C->>J: auditBriefing(draft)
    J-->>C: p. ej. 5/7
    Note over C: ⚠️ El modelo dice ✅ y el juez dice ✗
```

```ts
const naiveVerdictSchema = z.object({
  isGoodEnough: z.boolean().describe('¿El texto está listo para entregar?'),
  comment: z.string().describe('Comentario breve sobre la calidad'),
});
```

El evaluador ni siquiera ve los requisitos: **no tiene contra qué comparar**. Resultado: casi siempre responde `isGoodEnough: true`. Esa brecha entre el veredicto del modelo y la auditoría es la razón de ser de la rúbrica.

### C) Reflexión con rúbrica

```mermaid
stateDiagram-v2
    [*] --> Borrador: generateText(TASK)
    Borrador --> Critica: iteration++
    Critica --> Fin: critique.isComplete = true
    Critica --> Reescritura: hay faltantes
    Reescritura --> Critica: iteration menor que MAX_ITERATIONS (3)
    Reescritura --> Fin: iteration = 3
    Fin --> Auditoria: auditBriefing(draft)
    Auditoria --> [*]

    state Critica {
        [*] --> Revisor
        Revisor: Revisor estricto - Output.object(criticSchema)
        Revisor: REQUISITOS + TEXTO A REVISAR
    }
    state Reescritura {
        [*] --> Escritor
        Escritor: "Corrige ÚNICAMENTE los puntos señalados"
        Escritor: BRIEFING ACTUAL + CORRIGE + CONTEXTO
    }
```

Esquema del crítico:

```ts
const criticSchema = z.object({
  missing: z.array(z.object({
    requirementNumber: z.number(),
    evidence: z.string().describe('Cita LITERAL del texto que lo cumple, o "NINGUNA"'),
    passed: z.boolean(),
  })),
  isComplete: z.boolean().describe('TRUE solo si TODOS los requisitos se cumplen.'),
});
```

Lo que hace que funcione:

| Elemento | Efecto |
|----------|--------|
| Lista explícita de requisitos en el prompt del crítico | Hay **criterios** contra los que comparar |
| `evidence`: cita **literal** o `"NINGUNA"` | Obliga a buscar en el texto en vez de suponer |
| `instructions`: *"Es mejor marcar de más que de menos"* | Contrarresta la tendencia a aprobarse |
| Reescritura: *"corrige ÚNICAMENTE los puntos señalados, conserva lo que ya funcionaba"* | Evita romper lo que ya estaba bien |
| `CONTEXTO: VILLAIN_DOSSIER` en la reescritura | El escritor tiene los datos para corregir |
| `MAX_ITERATIONS = 3` | Techo del bucle (coste acotado) |

## 5. Comparativa típica

| Variante | steps | tokens | score (0–7) | iterations |
|----------|:----:|:------:|:-----------:|:----------:|
| Sin reflexión | 1 | bajo | 4–6 | — |
| Reflexión ingenua | 2 | medio | **igual que A** (no corrige nada) | — |
| Reflexión con rúbrica | 3–7 | alto | 6–7 | 1–3 |

> *"La reflexión ingenua cuesta tokens extra y casi no mejora nada: el modelo se aprueba a sí mismo. Reflexionar no sirve por reflexionar. Sirve cuando hay criterios concretos contra los que comparar. Y aun así, el revisor sigue siendo el mismo modelo que escribió. Separar los roles en dos agentes es el patrón **Evaluator-Optimizer**."*

## 6. Ideas clave

- **Juez del modelo ≠ verdad.** El crítico de C puede decir `isComplete: true` y el juez programático seguir marcando ✗ (por ejemplo, en `RIESGO:` con markdown). Por eso la nota final la pone `auditBriefing`.
- **Si el criterio es verificable por código, verifícalo por código.** Eso lleva directamente al patrón [05 Prompt chaining](./05-prompt-chaining.md), donde el gate es código.

## 7. Ejercicios propuestos

1. Sustituye el crítico del modelo por `auditBriefing` dentro del bucle (crítica determinista). ¿Cuántas iteraciones hacen falta ahora?
2. Usa un modelo distinto para el crítico (Evaluator-Optimizer con dos modelos).
3. Sube `MAX_ITERATIONS` a 6 y observa si el score sigue subiendo o se estanca.
4. Añade un requisito nuevo (p. ej. "menciona el poder") y su check en el juez.
