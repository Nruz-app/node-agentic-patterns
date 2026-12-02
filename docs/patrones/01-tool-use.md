# Patrón 01 · Tool use (uso de herramientas)

[← Guía de uso](../03-guia-de-uso.md) · [Índice](../README.md) · [Siguiente: 02 Planning →](./02-planning.md)

| | |
|---|---|
| **Archivo** | `src/patterns/01-tool-use/tool-use.ts` |
| **Menú** | `1` → `toolUseMain()` |
| **Variantes** | A) sin herramientas · B) con herramientas |
| **Juez programático** | No (verificación manual contra el catálogo) |

## 1. ¿Qué es?

Darle al modelo **funciones que puede invocar** (herramientas) para obtener datos que no tiene. El modelo decide *cuándo* y *con qué argumentos* llamarlas; el código las ejecuta y le devuelve el resultado.

> *"El catálogo de cursos NO está en el entrenamiento del modelo. Sin herramientas, el modelo inventa precios y cursos con total confianza o, en su defecto, no hace nada. Con herramientas, consulta el dato real."*

## 2. Los datos: `COURSE_CATALOG`

| id | Título | Horas | Precio USD | Nivel | Alumnos |
|----|--------|------:|-----------:|-------|--------:|
| `ts-01` | TypeScript desde cero | 22 | 19.99 | basic | 48 120 |
| `nest-02` | NestJS: API REST modular | 31 | 24.99 | intermediate | 22 450 |
| `flu-03` | Flutter: apps multiplataforma | 46 | 29.99 | intermediate | 61 300 |
| `agt-04` | Agentes de IA con TypeScript | 18 | 34.99 | advanced | 1 890 |
| `dkr-05` | Docker para desarrolladores | 14 | 17.99 | basic | 35 770 |

**Pregunta:**
> ¿Cuánto costarían juntos el curso de TypeScript y el de Docker con un 20% de descuento? Dame también las horas totales.

### ✅ Respuesta correcta

| Cálculo | Resultado |
|---------|-----------|
| 19.99 + 17.99 | 37.98 USD |
| 37.98 × 0.80 | **30.38 USD** (30.384) |
| 22 h + 14 h | **36 horas** |

## 3. La herramienta: `findCourses`

```ts
const findCourses = tool({
  description: 'Buscar cursos en el catálogo de DevTalles, por texto, por título o por nivel. ' +
               'Utilízala siempre antes de responder cualquier pregunta sobre cursos, precios, cantidad de alumnos.',
  inputSchema: z.object({
    text: z.string().optional().describe('Texto a buscar en el título del curso.'),
    level: z.enum(['basic', 'intermediate', 'advanced']).optional(),
  }),
  execute: async ({ text, level }) => { /* filtra COURSE_CATALOG */ },
});
```

| Entrada | Lógica | Salida |
|---------|--------|--------|
| `text?` | `title.toLowerCase().includes(text.toLowerCase())` | `{ found: number, courses: Course[] }` |
| `level?` | `course.level === level` | |
| ninguno | devuelve todo el catálogo | |

> La `description` de una herramienta **es parte del prompt**: le dice al modelo cuándo usarla ("Utilízala siempre antes de responder…").

## 4. Flujo de las variantes

### A) Sin herramientas

```mermaid
flowchart LR
    Q["QUESTION"] --> G["generateText<br/>(sin tools)"]
    G --> R["Respuesta<br/>precios inventados<br/>o 'no tengo acceso'"]
```

Una sola llamada. El modelo **no puede** conocer los precios: o se los inventa (alucinación con total confianza) o se niega.

### B) Con herramientas

```mermaid
sequenceDiagram
    autonumber
    participant C as Código
    participant SDK as generateText
    participant LLM as Modelo
    participant T as findCourses

    C->>SDK: prompt + tools{findCourses} + instructions + stopWhen(6)
    SDK->>LLM: step 1
    LLM-->>SDK: tool call findCourses({text:"TypeScript"})
    LLM-->>SDK: tool call findCourses({text:"Docker"})
    SDK->>T: execute
    T-->>SDK: {found:1, courses:[ts-01]}
    SDK->>T: execute
    T-->>SDK: {found:1, courses:[dkr-05]}
    SDK->>LLM: step 2 (con los resultados)
    LLM-->>SDK: "Juntos: 30,38 USD con descuento, 36 horas"
    SDK-->>C: { text }
```

Claves de configuración:

| Opción | Valor | Por qué |
|--------|-------|---------|
| `tools` | `{ findCourses }` | La capacidad de consultar |
| `stopWhen` | `stepCountIs(6)` | **Circuit breaker**: el bucle tool → modelo no puede ser infinito |
| `instructions` | "No inventes precios, duraciones ni nombres de cursos. Consúltalos siempre con las herramientas disponibles." | Obliga a usar la herramienta |

> Sin `stopWhen`, el SDK haría **un solo step**: ejecutaría la herramienta pero el modelo nunca vería el resultado para redactar la respuesta.

## 5. Ejecución típica

```
==== Comparativa ====
┌──────────────────┬───────┬─────────────┐
│ (index)          │ steps │ totalTokens │
├──────────────────┼───────┼─────────────┤
│ Sin herramientas │ 1     │ ~300        │
│ Con herramientas │ 2-3   │ ~2000       │
└──────────────────┴───────┴─────────────┘
```

(Los números exactos dependen del modelo.) La variante B cuesta más tokens porque envía las definiciones de herramientas y los resultados al modelo, pero da **el dato real**.

## 6. Cuándo usarlo

| ✅ Úsalo cuando | ❌ No hace falta cuando |
|-----------------|-------------------------|
| La respuesta depende de datos privados, actuales o externos | El conocimiento general del modelo basta |
| Hay que calcular con precisión (puede añadirse una tool de cálculo) | La tarea es puramente creativa |
| Una consulta (o varias independientes) resuelven la pregunta | Cada consulta depende de la anterior → [ReAct](./04-react.md) |

## 7. Ejercicios propuestos

1. Pregunta por "los cursos intermedios" y observa si el modelo usa el parámetro `level`.
2. Añade una tool `calculate` para que el descuento no lo calcule el modelo.
3. Quita la frase "Utilízala siempre…" de la `description` y compara si el modelo sigue llamando a la herramienta.
4. Baja `stepCountIs(6)` a `stepCountIs(1)` y observa qué pasa con la respuesta final.
