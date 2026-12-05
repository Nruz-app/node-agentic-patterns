# Patrón 06 · Plan-and-Execute (planificar y ejecutar)

[← 05 Prompt chaining](./05-prompt-chaining.md) · [Índice](../README.md) · [Siguiente: 07 CodeAct →](./07-code-act.md)

| | |
|---|---|
| **Archivo** | `src/patterns/06-plan-and-execute/plan-execute.ts` |
| **Menú** | `6` → `planAndExecuteMain()` |
| **Variantes** | A) ReAct · B) Plan-and-Execute — sobre una tarea **predecible** y una **adaptativa** |
| **Juez programático** | ✅ `auditReport(text)` — 2 verificaciones (tarea adaptativa) |

## 1. ¿Qué es el patrón Plan-and-Execute?

Plan-and-Execute permite que un agente de IA resuelva una tarea **con muy pocas llamadas al modelo** separando dos trabajos: el modelo escribe **de una vez** la lista completa de herramientas que hay que llamar (el plan), y luego el **código** la ejecuta solo, sin volver a preguntar al modelo. Al final, una única llamada redacta la respuesta con todos los resultados.

> **En una línea:** el modelo planifica (1 llamada) → el código ejecuta (0 llamadas) → el modelo redacta (1 llamada).

1. **Planificar:** el modelo produce el plan **completo** en **una sola llamada** (lista de llamadas a herramientas con sus argumentos).
2. **Ejecutar:** el **código** recorre el plan y ejecuta las herramientas **sin consultar al modelo**.
3. **Sintetizar:** una única llamada redacta la respuesta con todos los resultados.

## 2. Una analogía

Hacer la **lista de la compra** en casa y luego recorrer el supermercado sin pensar: rápido y barato. Pero si en la lista pone "si hay oferta de fruta, compra más", no puedes saberlo hasta llegar: la lista se escribió antes de ver la tienda.

## 3. ¿Qué problema resuelve?

- **Frente a ReAct:** ReAct consulta al modelo **en cada paso**, lo que cuesta llamadas, tokens y latencia. Aquí son **2 llamadas en total**, haya los pasos que haya.
- **Su límite:** el plan se decide **antes de ver ningún dato**. Si un paso depende del resultado de otro, el plan va a ciegas y se equivoca.

| Comparado con… | Diferencia |
|----------------|-----------|
| [ReAct (04)](./04-react.md) | ReAct hace una llamada al modelo **por cada paso**. Aquí: 2 llamadas en total. |
| [Planning (02)](./02-planning.md) | En Planning cada paso lo **razona el modelo**. Aquí cada paso es una **llamada a herramienta** que ejecuta el código. |

## 4. Diagrama sencillo

```mermaid
flowchart LR
    T["Tarea"] --> P["Modelo<br/>escribe el plan<br/>1 llamada"]
    P --> E["Código<br/>ejecuta cada paso<br/>0 llamadas"]
    E --> S["Modelo<br/>redacta el informe<br/>1 llamada"]
```

## 5. Caso práctico del laboratorio

**La situación:** tras recapturar a los villanos, el oficial de control de la prisión tiene dos herramientas: `getCellStatus(villain)` (bloque, celda, integridad de la celda) y `getGuardLog(villain)` (incidentes registrados por los guardias). El lab prueba **dos tareas**:

- **Predecible:** *"Informe de estado de los 4 villanos"*. Se sabe de antemano qué consultar (4 celdas + 4 bitácoras) → **gana Plan-and-Execute** (mismo informe, mucho más barato).
- **Adaptativa (la que se ejecuta):** *"Revisa la bitácora de los 4. SOLO para los que tengan 2 o más incidentes, consulta su celda e indica si la integridad es inferior a 50."* Lo correcto es reportar solo a **Mirror Master** (2 incidentes, integridad **41**).

**Paso a paso con Plan-and-Execute:**

1. El modelo, con *"NO resuelvas la tarea. Lista todas las consultas necesarias"*, devuelve un plan como JSON: `[{ tool, villain, why }, …]`.
2. El código ejecuta `executors[step.tool](step.villain)` para cada paso, **sin el modelo**.
3. Una llamada final redacta el informe *"usando ÚNICAMENTE los resultados"*.

En la tarea adaptativa, el plan se escribió sin saber quién tendría incidentes, así que consulta todas las celdas "por si acaso" y el informe acaba mencionando integridades que no se pidieron.

## 6. Los casos: sin patrón vs con patrón

| Variante | Qué hace | Tarea predecible | Tarea adaptativa |
|----------|----------|------------------|------------------|
| **A) ReAct** | Un bucle de tools con `stopWhen(15)`: decide tras ver cada resultado | ✅ correcto, pero más caro | ✅ solo Mirror Master (2 / 2) |
| **B) Plan-and-Execute** | Plan (1) → ejecución por código → síntesis (1) | ✅ correcto y **barato** | ❌ plan a ciegas (0–1 / 2) |

---

## En detalle

### Los datos: la prisión tras la recaptura

#### Celdas (`CELLS`, clave `nombre_en_minusculas`)

| Villano | Bloque | Celda | Integridad | Última inspección |
|---------|:-----:|:----:|:----------:|-------------------|
| Mister Freeze | C | 12 | 97 | 2026-08-20 |
| Killgrave | A | 3 | 88 | 2026-08-21 |
| **Mirror Master** | D | 1 | **41** | 2026-08-15 |
| Juggernaut | B | 7 | 73 | 2026-08-19 |

#### Bitácoras (`LOGS`, clave `nombre en minúsculas`)

| Villano | Incidentes | Entradas |
|---------|:---------:|----------|
| Mister Freeze | 0 | Sin novedad ×2 |
| Killgrave | 1 | Intentó hablar con un guardia |
| **Mirror Master** | **2** | Superficie de la puerta pulida · Reflejo detectado en el suelo |
| Juggernaut | 0 | Sin novedad |

#### Capa de datos compartida

```mermaid
flowchart LR
    subgraph DATA["Funciones planas"]
        F1["getCellStatus(villain)"]
        F2["getGuardLog(villain)"]
    end
    subgraph REACT["Usadas por ReAct"]
        T1["tool getCellStatus"]
        T2["tool getGuardLog"]
    end
    subgraph PAE["Usadas por Plan-and-Execute"]
        EX["executors = { getCellStatus, getGuardLog }"]
    end
    T1 --> F1
    T2 --> F2
    EX --> F1
    EX --> F2
```

Las mismas funciones sirven a las **tools** (que invoca el modelo) y al **ejecutor** (que invoca el código).

### El plan como dato

```ts
const planSchema = z.object({
  steps: z.array(z.object({
    tool: z.enum(['getCellStatus', 'getGuardLog']),   // solo herramientas que existen
    villain: z.string(),
    why: z.string().describe('Qué aporta este paso al informe'),
  })).min(1).max(12),
});
```

`z.enum` garantiza que el plan **solo** contenga herramientas reales: el ejecutor puede hacer `executors[step.tool](step.villain)` con seguridad de tipos.

### Flujo de cada variante

#### A) ReAct

```mermaid
sequenceDiagram
    autonumber
    participant LLM as Modelo
    participant T as tools

    loop hasta stepCountIs(15)
        LLM->>T: getGuardLog / getCellStatus
        T-->>LLM: resultado
        Note over LLM: decide la siguiente<br/>acción viendo el resultado
    end
    LLM-->>LLM: Informe
```

#### B) Plan-and-Execute

```mermaid
sequenceDiagram
    autonumber
    participant C as Código
    participant LLM as Modelo
    participant EX as executors

    rect rgba(100,150,255,0.12)
    Note over C,LLM: FASE 1 · PLANIFICAR (1 llamada, sin tools)
    C->>LLM: task + "NO resuelvas. Lista TODAS las consultas"<br/>Output.object(planSchema)
    LLM-->>C: steps[ {tool, villain, why} ]
    end

    rect rgba(100,255,150,0.12)
    Note over C,EX: FASE 2 · EJECUTAR (0 llamadas al modelo)
    loop plan.steps.map
        C->>EX: executors[step.tool](step.villain)
        EX-->>C: resultado
    end
    end

    rect rgba(255,200,100,0.12)
    Note over C,LLM: FASE 3 · SINTETIZAR (1 llamada)
    C->>LLM: TAREA + RESULTADOS (JSON)<br/>"usa ÚNICAMENTE los resultados"
    LLM-->>C: Informe
    end
```

### Dos tareas, dos ganadores

#### Tarea predecible (comentada en `planAndExecuteMain`)

> *"Genera un informe de estado de Mister Freeze, Killgrave, Mirror Master y Juggernaut: bloque y celda, integridad, incidentes."*

Se sabe de antemano qué consultar: 4 × `getCellStatus` + 4 × `getGuardLog`. **Plan-and-Execute gana**: mismo informe con muchas menos llamadas y tokens.

#### Tarea adaptativa (la que se ejecuta)

> *"Revisa la bitácora de los 4. SOLO para los villanos con 2 o más incidentes, consulta el estado de su celda e indica si la integridad es inferior a 50."*

**El segundo paso depende del resultado del primero.**

```mermaid
flowchart TD
    subgraph R["ReAct ✅"]
        R1["getGuardLog × 4"] --> R2{"¿incidents ≥ 2?"}
        R2 -->|"solo Mirror Master"| R3["getCellStatus('Mirror Master')<br/>integridad 41 menor que 50"]
        R3 --> R4["Informe: solo Mirror Master"]
    end
    subgraph P["Plan-and-Execute ❌"]
        P1["Plan a ciegas:<br/>no sabe quién tendrá ≥ 2 incidentes"] --> P2["getGuardLog × 4<br/>+ getCellStatus × 4 (por si acaso)"]
        P2 --> P3["Informe con 97, 88, 73, 41"]
    end
```

#### Juez: `auditReport(text)`

| Check | Verificación |
|-------|--------------|
| Señala a Mirror Master con integridad 41 | `includes('mirror master') && /\b41\b/` |
| No reporta la integridad de los demás | `!/\b(97\|88\|73)\b/` |

#### Comparativa típica (tarea adaptativa)

| Variante | steps | tokens | score (0–2) |
|----------|:----:|:------:|:-----------:|
| ReAct | 3–6 | alto | 2 |
| Plan-and-Execute | 2 | **bajo** | 0–1 |

> *"Plan-and-Execute compra coste: menos llamadas, menos tokens. Lo paga con adaptabilidad: el plan se decide antes de ver ningún dato. Si un paso depende del resultado de otro, vuelve a ReAct."*

### Detalles del código

- `getCellStatus` normaliza el nombre con `toLowerCase().replaceAll(' ', '_')` ("Mirror Master" → `mirror_master`); `getGuardLog` solo con `toLowerCase()`. Un nombre inexistente devuelve `{ error: 'Sin celda registrada: …' }`.
- En `PREDICTABLE_TASK` hay un villano comentado (`The Shocker`) que **no** está en los datos: sirve para ver cómo cada variante maneja datos faltantes (la síntesis dice *"Si falta un dato, indícalo; no lo inventes"*).
- Para ejecutar la comparación predecible, descomenta en `planAndExecuteMain()` las líneas de `a` y `b` y sus filas en `console.table`.

---

## 7. Palabras clave del patrón

### Conceptos

| Término | Qué significa | Dónde está en el código |
|---------|---------------|-------------------------|
| **Plan como dato** | El plan es JSON validado: herramienta + argumento + motivo | `planSchema` (`tool`, `villain`, `why`) |
| **`z.enum` de herramientas** | Garantiza que el plan solo use herramientas que existen | `tool: z.enum(['getCellStatus', 'getGuardLog'])` |
| **Ejecutor** | Código que recorre el plan y llama a las funciones sin el modelo | `executors[step.tool](step.villain)` |
| **Síntesis** | Llamada final que redacta con los resultados | Fase 3 de `withPlanAndExecute` |
| **Tarea predecible** | Los pasos se conocen antes de empezar | `PREDICTABLE_TASK` |
| **Tarea adaptativa** | Un paso depende del resultado de otro | `ADAPTIVE_TASK` |
| **Planificar a ciegas** | Decidir los pasos sin haber visto ningún dato | El fallo de B en la tarea adaptativa |
| **Re-planificación** | Volver a planificar tras ver resultados (híbrido con ReAct) | Ejercicio 3 |

### Frases clave que guían al modelo

| Frase (literal del código) | Dónde | Qué consigue |
|----------------------------|-------|--------------|
| *"NO resuelvas la tarea. Lista todas las consultas necesarias para resolverla, en orden."* | `instructions` del planificador | Que devuelva un plan, no una respuesta |
| *"Herramientas disponibles: getCellStatus(villain), getGuardLog(villain)."* | `instructions` del planificador | El planificador conoce las tools aunque no se le pasen como `tools` |
| *"Qué aporta este paso al informe"* | `.describe()` de `why` | Cada paso queda justificado |
| *"Redacta el informe usando ÚNICAMENTE los resultados proporcionados."* | `instructions` de la síntesis | Nada de datos inventados |
| *"Si falta un dato, indícalo; no lo inventes."* | `instructions` de la síntesis | Manejo honesto de `{ error }` |
| *"Consulta siempre las herramientas. No inventes datos."* | `instructions` de ReAct (A) | El bucle usa las tools en cada paso |

## 8. En código (AI SDK v7)

```ts
// 1 · Planificar: una llamada, sin tools, salida estructurada
const { output: plan } = await generateText({
  model, prompt: task,
  output: Output.object({ schema: planSchema }),
  instructions: 'NO resuelvas la tarea. Lista todas las consultas necesarias…',
});

// 2 · Ejecutar: solo código
const results = plan.steps.map((step) => ({
  step: `${step.tool}(${step.villain})`,
  result: executors[step.tool](step.villain),
}));

// 3 · Sintetizar: una llamada
const { text } = await generateText({
  model,
  prompt: `TAREA:\n${task}\n\nRESULTADOS:\n${JSON.stringify(results, null, 2)}`,
  instructions: 'Redacta el informe usando ÚNICAMENTE los resultados proporcionados…',
});
```

## 9. Cuándo usarlo

| ✅ Úsalo cuando | ❌ No hace falta cuando |
|-----------------|-------------------------|
| Los pasos se conocen de antemano (tarea predecible) | Un paso depende del resultado de otro → [ReAct](./04-react.md) |
| Importa el coste y la latencia | Hay que adaptarse a lo que aparezca |
| Los pasos son independientes (se pueden paralelizar) | Las consultas son muchas y repetitivas → [CodeAct](./07-code-act.md) |

## 10. Ejercicios propuestos

1. Activa la tarea predecible y compara tokens entre ReAct y Plan-and-Execute.
2. Añade *The Shocker* a la tarea y observa el manejo del `{ error }`.
3. Implementa **re-planificación**: tras ejecutar, si hay resultados que cambian el plan, llama otra vez al planificador con los resultados (híbrido Plan-and-Execute + ReAct).
4. Ejecuta los pasos del plan en paralelo con `Promise.all` (son independientes).
