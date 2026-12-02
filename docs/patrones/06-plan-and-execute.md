# Patrón 06 · Plan-and-Execute (planificar y ejecutar)

[← 05 Prompt chaining](./05-prompt-chaining.md) · [Índice](../README.md) · [Siguiente: Comparativa →](../07-comparativa-de-patrones.md)

| | |
|---|---|
| **Archivo** | `src/patterns/06-plan-and-execute/plan-execute.ts` |
| **Menú** | `6` → `planAndExecuteMain()` |
| **Variantes** | A) ReAct · B) Plan-and-Execute — sobre una tarea **predecible** y una **adaptativa** |
| **Juez programático** | ✅ `auditReport(text)` — 2 verificaciones (tarea adaptativa) |

## 1. ¿Qué es?

Separar **planificación** y **ejecución** en dos fases distintas:

1. **Planificar:** el modelo produce el plan **completo** en **una sola llamada** (lista de llamadas a herramientas con sus argumentos).
2. **Ejecutar:** el **código** recorre el plan y ejecuta las herramientas **sin consultar al modelo**.
3. **Sintetizar:** una única llamada redacta la respuesta con todos los resultados.

| Comparado con… | Diferencia |
|----------------|-----------|
| [ReAct (04)](./04-react.md) | ReAct hace una llamada al modelo **por cada paso**. Aquí: 2 llamadas en total. |
| [Planning (02)](./02-planning.md) | En Planning cada paso lo **razona el modelo**. Aquí cada paso es una **llamada a herramienta** que ejecuta el código. |

## 2. Los datos: la prisión tras la recaptura

### Celdas (`CELLS`, clave `nombre_en_minusculas`)

| Villano | Bloque | Celda | Integridad | Última inspección |
|---------|:-----:|:----:|:----------:|-------------------|
| Mister Freeze | C | 12 | 97 | 2026-08-20 |
| Killgrave | A | 3 | 88 | 2026-08-21 |
| **Mirror Master** | D | 1 | **41** | 2026-08-15 |
| Juggernaut | B | 7 | 73 | 2026-08-19 |

### Bitácoras (`LOGS`, clave `nombre en minúsculas`)

| Villano | Incidentes | Entradas |
|---------|:---------:|----------|
| Mister Freeze | 0 | Sin novedad ×2 |
| Killgrave | 1 | Intentó hablar con un guardia |
| **Mirror Master** | **2** | Superficie de la puerta pulida · Reflejo detectado en el suelo |
| Juggernaut | 0 | Sin novedad |

### Capa de datos compartida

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

## 3. El plan como dato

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

## 4. Flujo de cada variante

### A) ReAct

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

### B) Plan-and-Execute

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

## 5. Dos tareas, dos ganadores

### Tarea predecible (comentada en `planAndExecuteMain`)

> *"Genera un informe de estado de Mister Freeze, Killgrave, Mirror Master y Juggernaut: bloque y celda, integridad, incidentes."*

Se sabe de antemano qué consultar: 4 × `getCellStatus` + 4 × `getGuardLog`. **Plan-and-Execute gana**: mismo informe con muchas menos llamadas y tokens.

### Tarea adaptativa (la que se ejecuta)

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

### Juez: `auditReport(text)`

| Check | Verificación |
|-------|--------------|
| Señala a Mirror Master con integridad 41 | `includes('mirror master') && /\b41\b/` |
| No reporta la integridad de los demás | `!/\b(97\|88\|73)\b/` |

### Comparativa típica (tarea adaptativa)

| Variante | steps | tokens | score (0–2) |
|----------|:----:|:------:|:-----------:|
| ReAct | 3–6 | alto | 2 |
| Plan-and-Execute | 2 | **bajo** | 0–1 |

> *"Plan-and-Execute compra coste: menos llamadas, menos tokens. Lo paga con adaptabilidad: el plan se decide antes de ver ningún dato. Si un paso depende del resultado de otro, vuelve a ReAct."*

## 6. Detalles del código

- `getCellStatus` normaliza el nombre con `toLowerCase().replaceAll(' ', '_')` ("Mirror Master" → `mirror_master`); `getGuardLog` solo con `toLowerCase()`. Un nombre inexistente devuelve `{ error: 'Sin celda registrada: …' }`.
- En `PREDICTABLE_TASK` hay un villano comentado (`The Shocker`) que **no** está en los datos: sirve para ver cómo cada variante maneja datos faltantes (la síntesis dice *"Si falta un dato, indícalo; no lo inventes"*).
- Para ejecutar la comparación predecible, descomenta en `planAndExecuteMain()` las líneas de `a` y `b` y sus filas en `console.table`.

## 7. Ejercicios propuestos

1. Activa la tarea predecible y compara tokens entre ReAct y Plan-and-Execute.
2. Añade *The Shocker* a la tarea y observa el manejo del `{ error }`.
3. Implementa **re-planificación**: tras ejecutar, si hay resultados que cambian el plan, llama otra vez al planificador con los resultados (híbrido Plan-and-Execute + ReAct).
4. Ejecuta los pasos del plan en paralelo con `Promise.all` (son independientes).
