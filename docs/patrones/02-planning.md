# Patrón 02 · Planning (planificación)

[← 01 Tool use](./01-tool-use.md) · [Índice](../README.md) · [Siguiente: 03 Reflection →](./03-reflection.md)

| | |
|---|---|
| **Archivo** | `src/patterns/02-planning/planning.ts` |
| **Menú** | `2` → `planningMain()` |
| **Variantes** | A) sin planificación · B) con planificación (plan → ejecución por pasos → síntesis) |
| **Juez programático** | No (checklist manual impresa en consola) |

## 1. ¿Qué es?

El modelo **descompone la tarea en pasos ANTES de ejecutar**. Luego cada paso se resuelve por separado y arrastra su resultado al siguiente. Al final, una llamada integra todo.

> *"Sin planificación, el modelo intenta resolver todo de una vez y pierde restricciones por el camino: manda un héroe que no contrarresta el poder del villano, se pasa de las horas disponibles, o captura a un villano después de que otro ya haya liberado a media prisión."*

## 2. El escenario

### Villanos (`VILLAINS`)

| Alias | Poder | Solo lo detiene | Amenaza | Libera a otros* |
|-------|-------|-----------------|:------:|:---:|
| Mister Freeze | congela todo a su alrededor | fuego | 1 | |
| Killgrave | controla mentes con la voz | tecnología | 2 | |
| Mirror Master | viaja por la dimensión espejo y **puede sacar a otros de sus celdas** | tecnología | 3 | ✅ |
| Doctor Light | absorbe y redirige cualquier fuente de energía luminosa | luz | 4 | |
| Juggernaut | fuerza imparable | telequinesis | 5 | |
| Solomon Grundy | regenera su cuerpo | luz | 6 | |
| The Shade | se vuelve intangible en las sombras | luz | 7 | |

\* `freesOthers` **no aparece** en el texto del escenario: el modelo tiene que **deducirlo** leyendo el poder de Mirror Master.

### Héroes (`HEROES`)

| Alias | Especialidad | Horas | Operaciones posibles (2 h c/u) |
|-------|--------------|:----:|:---:|
| Antorcha Humana | fuego | 6 | 3 |
| Green Lantern | luz | 4 | 2 |
| Iron Man | tecnología | 5 | 2 |
| Jean Grey | telequinesis | 3 | 1 |
| Superman | fuego \| luz | 2 | 1 |

### Las 4 restricciones cruzadas

1. Cada villano solo cae ante **una especialidad** concreta.
2. Cada héroe tiene un **límite de horas** (presupuesto individual; pueden operar en paralelo).
3. Cada operación consume **2 horas** del héroe asignado.
4. **Mirror Master debe ir primero** (puede liberar a los demás), luego por prioridad de amenaza.

### ✅ Una solución válida

```mermaid
flowchart LR
    subgraph IM["Iron Man · 5 h"]
        MM["1 · Mirror Master<br/>2 h"] --> KG["3 · Killgrave<br/>2 h"]
    end
    subgraph AH["Antorcha Humana · 6 h"]
        MF["2 · Mister Freeze<br/>2 h"]
    end
    subgraph GL["Green Lantern · 4 h"]
        DL["4 · Doctor Light<br/>2 h"] --> SG["6 · Solomon Grundy<br/>2 h"]
    end
    subgraph JG["Jean Grey · 3 h"]
        JU["5 · Juggernaut<br/>2 h"]
    end
    subgraph SM["Superman · 2 h"]
        SH["7 · The Shade<br/>2 h"]
    end
```

| Recurso | Uso | ¿Dentro del límite? |
|---------|-----|:---:|
| Iron Man | 2 ops = 4 h de 5 | ✅ |
| Antorcha Humana | 1 op = 2 h de 6 | ✅ |
| Green Lantern | 2 ops = 4 h de 4 | ✅ (justo) |
| Jean Grey | 1 op = 2 h de 3 | ✅ |
| Superman | 1 op = 2 h de 2 (usa *luz*) | ✅ (justo) |

**La trampa:** hay **3 villanos de luz** y Green Lantern solo puede con 2. El tercero requiere darse cuenta de que **Superman** (`fuego|luz`) cubre luz. Si Superman se gasta en Mister Freeze, el operativo deja de ser viable. Es exactamente el tipo de restricción que se pierde al resolver "de un tirón".

## 3. Flujo de las variantes

### A) Sin planificación

```mermaid
flowchart LR
    M["MISSION<br/>(reglas + escenario)"] --> G["generateText<br/>una sola llamada"] --> R["Operativo<br/>(suele romper alguna regla)"]
    R --> V["⚠️ Checklist manual:<br/>¿Mirror Master primero?<br/>¿especialidad correcta?<br/>¿orden de amenaza?<br/>¿horas excedidas?"]
```

### B) Con planificación — 3 fases

```mermaid
sequenceDiagram
    autonumber
    participant C as Código
    participant LLM as Modelo
    participant T as tracer (compartido)

    rect rgba(100,150,255,0.12)
    Note over C,LLM: FASE 1 · Planificar (buildPlan)
    C->>LLM: MISSION + "NO resuelvas, solo descompón"<br/>Output.object(planSchema)
    LLM-->>C: steps[ {goal, reason} ] (2..15)
    end

    rect rgba(100,255,150,0.12)
    Note over C,LLM: FASE 2 · Ejecutar paso a paso
    loop por cada step
        C->>LLM: MISSION + "Resuelto hasta ahora" + paso actual<br/>"Resuelve únicamente el paso indicado"
        LLM-->>C: texto del paso
        C->>C: findings.push("[goal] texto")
    end
    end

    rect rgba(255,200,100,0.12)
    Note over C,LLM: FASE 3 · Sintetizar
    C->>LLM: MISSION + RESULTADOS PARCIALES (findings)
    LLM-->>C: Operativo final
    end
    C->>T: summary() → steps, totalTokens
```

### El esquema del plan

```ts
const planSchema = z.object({
  steps: z.array(z.object({
    goal:   z.string().describe('Qué resuelve este paso, en una frase'),
    reason: z.string().describe('¿Por qué es necesario? y ¿Por qué va en esta posición?'),
  })).min(2).max(15).describe('Pasos ordenados. Cada paso resuelve UNA sola cosa'),
});
```

`Output.object({ schema })` obliga al modelo a devolver JSON válido según el esquema; el SDK lo valida y lo entrega tipado en `output.steps`.

Un plan típico generado:

1. Identificar villanos capaces de liberar a otros (→ Mirror Master).
2. Emparejar cada villano con la especialidad que lo neutraliza.
3. Calcular cuántas operaciones puede hacer cada héroe.
4. Asignar héroes respetando el presupuesto de horas.
5. Ordenar las operaciones (Mirror Master primero, luego por amenaza).
6. Verificar viabilidad.

## 4. Comparativa

| | Sin planificación | Con planificación |
|---|:---:|:---:|
| Llamadas al modelo | 1 | 1 (plan) + N (pasos) + 1 (síntesis) |
| Tokens | bajo | **varias veces más** |
| Restricciones respetadas | a menudo falla alguna | normalmente todas |

> *"Planificar cuesta más llamadas y más tokens. Lo que compra es que las restricciones sobrevivan hasta el final. Si no hay restricciones que perder, no compra nada."*

## 5. Diferencias con otros patrones

| Patrón | ¿Quién ejecuta cada paso? | ¿El plan se adapta? |
|--------|---------------------------|---------------------|
| **Planning (02)** | El **modelo** razona cada paso | No (plan fijo) |
| [Plan-and-Execute (06)](./06-plan-and-execute.md) | El **código** ejecuta herramientas | No |
| [ReAct (04)](./04-react.md) | No hay plan: decide tras cada observación | Sí |

## 6. Observaciones del código

> 🔎 **Cuidado con la precedencia del operador ternario** al construir el prompt de cada paso. Una versión anterior del código tenía:
>
> ```ts
> (findings.length
>   ? `Resuelto hasta ahora: ${findings.join('\n----\n')}\n\n`
>   : '' + `Paso actual: ${step.goal}`),
> ```
>
> El `+ \`Paso actual…\`` quedaba **dentro** de la rama `false`, así que el "Paso actual" solo se enviaba en el **primer** paso. Ya está corregido; ahora el paso actual se envía siempre:
>
> ```ts
> (findings.length
>   ? `Resuelto hasta ahora: ${findings.join('\n----\n')}\n\n`
>   : '') +
> `Paso actual: ${step.goal}`,
> ```

> ℹ️ El comentario de bloque que muestra el escenario no incluye a Superman, pero `HEROES` sí lo contiene y se envía al modelo.

## 7. Ejercicios propuestos

1. Reintroduce a propósito el error del ternario (el paso actual solo en el primer paso) y compara el operativo final con la versión corregida.
2. Quita a Superman de `HEROES`: el operativo pasa a ser **inviable**. ¿Lo detecta cada variante? (La regla "Si el operativo no es viable, dilo" existe para esto.)
3. Añade un juez programático que verifique: Mirror Master primero, especialidades correctas y horas ≤ límite.
4. Prueba con un modelo pequeño: la brecha entre A y B suele crecer.
