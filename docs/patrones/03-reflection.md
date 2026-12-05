# Patrón 03 · Reflection (reflexión)

[← 02 Planning](./02-planning.md) · [Índice](../README.md) · [Siguiente: 04 ReAct →](./04-react.md)

| | |
|---|---|
| **Archivo** | `src/patterns/03-reflection/reflection.ts` |
| **Menú** | `3` → `reflectionMain()` |
| **Variantes** | A) sin reflexión · B) reflexión ingenua · C) reflexión con rúbrica |
| **Juez programático** | ✅ `auditBriefing(text)` — 7 verificaciones |

## 1. ¿Qué es el patrón Reflection?

Reflection permite que un agente de IA **revise y mejore su propio trabajo** mediante un bucle: genera un borrador → lo critica contra una lista de criterios → lo reescribe corrigiendo solo lo que falla → vuelve a criticar, hasta cumplirlo todo o agotar un número máximo de vueltas.

> **En una línea:** borrador → crítica con rúbrica → reescritura → … → versión final.

## 2. Una analogía

Entregar un trabajo con la **rúbrica del profesor** al lado. Si te preguntas "¿está bien?" sin rúbrica, siempre te parece que sí. Si repasas punto por punto ("¿puse la fecha? ¿cité las fuentes?"), encuentras lo que falta.

## 3. ¿Qué problema resuelve?

- **Sin el patrón:** el primer borrador suele dejarse algún requisito (un dato, un formato).
- **Reflexión ingenua (sin criterios):** el modelo se pregunta "¿está bien?" y **se aprueba a sí mismo**: gasta tokens sin mejorar.
- **Con rúbrica:** el crítico revisa **requisito por requisito** citando evidencia literal, y el escritor corrige solo lo señalado.

> *"La trampa del patrón: un modelo que se auto-evalúa SIN criterios tiende a aprobarse."*

## 4. Diagrama sencillo

```mermaid
flowchart LR
    B["Borrador"] --> C{"Crítica<br/>con rúbrica"}
    C -->|"falta algo"| R["Reescribir<br/>solo lo señalado"]
    R --> C
    C -->|"todo cumple<br/>o máx. 3 vueltas"| F["Versión final"]
    F --> J["Juez de código<br/>score 0-7"]
```

## 5. Caso práctico del laboratorio

**La situación:** hay que redactar un **briefing operativo de máximo 120 palabras** para capturar a *Mirror Master*, a partir de su expediente. Debe cumplir 6 requisitos: nombre real (Evan McCulloch), contramedida según su debilidad (espejos), última ubicación (almacén 7), cómplices (Killgrave), recompensa exacta (250.000 USD) y terminar con una línea que empiece por `RIESGO:`.

**Paso a paso con Reflection (rúbrica):**

1. El modelo escribe un primer borrador.
2. Un **revisor estricto** recibe los REQUISITOS y el TEXTO y devuelve, para cada uno, si se cumple y la **cita literal** que lo prueba (o `"NINGUNA"`).
3. Si falta algo, el escritor reescribe corrigiendo **únicamente** esos puntos, con el expediente como contexto.
4. Se repite hasta que el revisor diga `isComplete: true` o se llegue a `MAX_ITERATIONS = 3`.
5. El **juez programático** `auditBriefing` pone la nota real (0–7), sin fiarse del revisor.

## 6. Los casos: sin patrón vs con patrón

| Variante | Qué hace | Resultado típico | Por qué |
|----------|----------|------------------|---------|
| **A) Sin reflexión** | Un solo borrador | 4–6 / 7 | Se olvida algún requisito o el formato de `RIESGO:` |
| **B) Reflexión ingenua** | Borrador + "¿está listo?" sin criterios | **Igual que A**, y el modelo dice ✅ | No tiene contra qué comparar: se aprueba |
| **C) Reflexión con rúbrica** | Bucle crítica (requisito por requisito) → reescritura, máx. 3 | 6–7 / 7 | Hay criterios concretos y evidencia literal |

---

## En detalle

### La tarea

#### Expediente (`VILLAIN_DOSSIER`)

```
EXPEDIENTE: Mirror Master
  Nombre real: Evan McCulloch
  Poder: viaja por la dimensión espejo; puede extraer a otros de sus celdas
  Debilidad: los espejos requieren superficie reflectante intacta
  Última ubicación: distrito industrial, almacén 7
  Cómplices conocidos: Killgrave
  Recompensa: 250.000 USD
```

#### Encargo

Redactar un **briefing operativo de máximo 120 palabras** que cumpla 6 requisitos obligatorios (`REQUIREMENTS`):

1. Menciona el nombre real del villano
2. Indica una contramedida concreta basada en su debilidad
3. Especifica la última ubicación conocida
4. Nombra a sus cómplices
5. Incluye el monto exacto de la recompensa
6. Termina con una nueva línea que empiece por `RIESGO:` (sin negritas, viñetas, markdown ni espacios delante)

### El juez programático: `auditBriefing`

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

### Las tres variantes

#### A) Sin reflexión

```mermaid
flowchart LR
    T["TASK"] --> G["generateText"] --> D["briefing"] --> J["auditBriefing → score"]
```

#### B) Reflexión ingenua (sin criterios)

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

#### C) Reflexión con rúbrica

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

### Comparativa típica

| Variante | steps | tokens | score (0–7) | iterations |
|----------|:----:|:------:|:-----------:|:----------:|
| Sin reflexión | 1 | bajo | 4–6 | — |
| Reflexión ingenua | 2 | medio | **igual que A** (no corrige nada) | — |
| Reflexión con rúbrica | 3–7 | alto | 6–7 | 1–3 |

> *"La reflexión ingenua cuesta tokens extra y casi no mejora nada: el modelo se aprueba a sí mismo. Reflexionar no sirve por reflexionar. Sirve cuando hay criterios concretos contra los que comparar. Y aun así, el revisor sigue siendo el mismo modelo que escribió. Separar los roles en dos agentes es el patrón **Evaluator-Optimizer**."*

### Ideas clave

- **Juez del modelo ≠ verdad.** El crítico de C puede decir `isComplete: true` y el juez programático seguir marcando ✗ (por ejemplo, en `RIESGO:` con markdown). Por eso la nota final la pone `auditBriefing`.
- **Si el criterio es verificable por código, verifícalo por código.** Eso lleva directamente al patrón [05 Prompt chaining](./05-prompt-chaining.md), donde el gate es código.

---

## 7. Palabras clave del patrón

### Conceptos

| Término | Qué significa | Dónde está en el código |
|---------|---------------|-------------------------|
| **Borrador (draft)** | La versión actual del texto que se va mejorando | variable `draft` |
| **Crítica** | Evaluación del borrador contra los requisitos | `criticSchema` + revisor |
| **Rúbrica** | Lista explícita de criterios contra los que se compara | `REQUIREMENTS` |
| **Evidencia literal** | Cita exacta del texto que prueba que un requisito se cumple | campo `evidence` |
| **Reflexión ingenua** | Preguntar "¿está bien?" sin criterios: casi siempre dice que sí | `naiveReflection()` |
| **Máximo de iteraciones** | Techo del bucle para acotar el coste | `MAX_ITERATIONS = 3` |
| **Juez programático** | Código determinista que pone la nota real | `auditBriefing()` → `score` |
| **Evaluator-Optimizer** | Variante con dos roles separados: uno escribe, otro evalúa | Conclusión del lab |

### Frases clave que guían al modelo

| Frase (literal del código) | Dónde | Qué consigue |
|----------------------------|-------|--------------|
| *"Eres un revisor estricto. Verifica el texto UNO POR UNO contra cada requisito de la lista."* | `instructions` del crítico | Revisión exhaustiva, no global |
| *"No asumas que algo está cumplido: búscalo literalmente en el texto."* | `instructions` del crítico | Evita suposiciones |
| *"Es mejor marcar de más que de menos."* | `instructions` del crítico | Contrarresta la tendencia a aprobarse |
| *"Cita LITERAL del texto que lo cumple, o \"NINGUNA\""* | `.describe()` de `evidence` | Obliga a buscar la prueba |
| *"TRUE solo si TODOS los requisitos se cumplen."* | `.describe()` de `isComplete` | Condición de salida del bucle estricta |
| *"Reescribe el briefing corrigiendo ÚNICAMENTE los puntos señalados. Conserva lo que ya funcionaba."* | `instructions` del escritor | No rompe lo que ya estaba bien |
| *"Respeta el límite de 120 palabras."* | `instructions` del escritor | Evita que la corrección alargue el texto |

## 8. En código (AI SDK v7)

```ts
while (iteration < MAX_ITERATIONS) {
  iteration++;
  const { output: critique } = await generateText({
    model,
    output: Output.object({ schema: criticSchema }),
    prompt: `REQUISITOS: …\n\nTEXTO A REVISAR: \n ${draft}`,
    instructions: 'Eres un revisor estricto. Verifica el texto UNO POR UNO…',
  });
  if (critique.isComplete) break;

  const { text: revised } = await generateText({
    model,
    instructions: 'Reescribe el briefing corrigiendo ÚNICAMENTE los puntos señalados…',
    prompt: `BRIEFING ACTUAL:\n${draft}\n\nCORRIGE ESTOS PUNTOS:\n…\n\nCONTEXTO:\n${VILLAIN_DOSSIER}`,
  });
  draft = revised;
}
const score = printAudit(auditBriefing(draft)); // la nota la pone el código
```

## 9. Cuándo usarlo

| ✅ Úsalo cuando | ❌ No hace falta cuando |
|-----------------|-------------------------|
| La calidad se puede describir con criterios concretos | No hay criterios: la crítica será ingenua |
| El primer borrador suele dejarse detalles | El primer intento ya es suficientemente bueno |
| Los criterios son subjetivos (tono, claridad) y necesitan un modelo | El criterio se puede comprobar por código → [Prompt chaining](./05-prompt-chaining.md) con *gate* |

## 10. Ejercicios propuestos

1. Sustituye el crítico del modelo por `auditBriefing` dentro del bucle (crítica determinista). ¿Cuántas iteraciones hacen falta ahora?
2. Usa un modelo distinto para el crítico (Evaluator-Optimizer con dos modelos).
3. Sube `MAX_ITERATIONS` a 6 y observa si el score sigue subiendo o se estanca.
4. Añade un requisito nuevo (p. ej. "menciona el poder") y su check en el juez.
