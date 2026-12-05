# Patrón 01 · Tool use (uso de herramientas)

[← Guía de uso](../03-guia-de-uso.md) · [Índice](../README.md) · [Siguiente: 02 Planning →](./02-planning.md)

| | |
|---|---|
| **Archivo** | `src/patterns/01-tool-use/tool-use.ts` |
| **Menú** | `1` → `toolUseMain()` |
| **Variantes** | A) sin herramientas · B) con herramientas |
| **Juez programático** | No (verificación manual contra el catálogo) |

## 1. ¿Qué es el patrón Tool use?

Tool use permite que un agente de IA **consulte o haga cosas fuera de su cabeza**: le damos funciones (herramientas) con un nombre, una descripción y unos parámetros, y el modelo decide *cuándo* llamarlas y *con qué argumentos*. Nuestro código las ejecuta y le devuelve el resultado para que redacte la respuesta con datos reales.

> **En una línea:** el modelo pide el dato → el código lo busca → el modelo responde con el dato real.

## 2. Una analogía

Un vendedor nuevo al que le preguntan un precio. Sin acceso al sistema, **adivina** (y suena muy seguro). Con acceso al sistema, **consulta** y responde el precio correcto. La herramienta es "el acceso al sistema".

## 3. ¿Qué problema resuelve?

- **Sin el patrón:** el modelo solo sabe lo que aprendió en su entrenamiento. Si la pregunta depende de datos privados, actuales o externos, **inventa** (alucina) o se niega.
- **Con el patrón:** el modelo reconoce que le falta un dato, **llama a la herramienta** y usa la respuesta. El dato deja de depender de la memoria del modelo.

## 4. Diagrama sencillo

```mermaid
flowchart LR
    P["Pregunta"] --> M["Modelo"]
    M -->|"necesito el dato"| T["Herramienta<br/>findCourses"]
    T -->|"resultado real"| M
    M --> R["Respuesta<br/>con datos reales"]
```

## 5. Caso práctico del laboratorio

**La situación:** DevTalles tiene un catálogo de 5 cursos (`COURSE_CATALOG`) que **no existe en el entrenamiento** del modelo. Un alumno pregunta:

> *"¿Cuánto costarían juntos el curso de TypeScript y el de Docker con un 20% de descuento? Dame también las horas totales."*

**Paso a paso con Tool use:**

1. El modelo lee la pregunta y ve que necesita precio y horas de dos cursos que no conoce.
2. Llama a `findCourses({ text: "TypeScript" })` → recibe *TypeScript desde cero*: 19.99 USD, 22 h.
3. Llama a `findCourses({ text: "Docker" })` → recibe *Docker para desarrolladores*: 17.99 USD, 14 h.
4. Con los datos reales calcula: (19.99 + 17.99) × 0.80 = **30.38 USD** y 22 + 14 = **36 horas**.
5. Responde al alumno.

## 6. Los casos: sin patrón vs con patrón

| Variante | Qué hace | Resultado típico | Por qué |
|----------|----------|------------------|---------|
| **A) Sin herramientas** | Una sola llamada a `generateText`, sin `tools` | Precios inventados o "no tengo acceso" | El dato no está en el modelo |
| **B) Con herramientas** | `tools: { findCourses }` + instrucciones + `stopWhen(6)` | 30.38 USD y 36 h | El modelo consulta el catálogo antes de responder |

---

## En detalle

### Los datos: `COURSE_CATALOG`

| id | Título | Horas | Precio USD | Nivel | Alumnos |
|----|--------|------:|-----------:|-------|--------:|
| `ts-01` | TypeScript desde cero | 22 | 19.99 | basic | 48 120 |
| `nest-02` | NestJS: API REST modular | 31 | 24.99 | intermediate | 22 450 |
| `flu-03` | Flutter: apps multiplataforma | 46 | 29.99 | intermediate | 61 300 |
| `agt-04` | Agentes de IA con TypeScript | 18 | 34.99 | advanced | 1 890 |
| `dkr-05` | Docker para desarrolladores | 14 | 17.99 | basic | 35 770 |

#### ✅ Respuesta correcta

| Cálculo | Resultado |
|---------|-----------|
| 19.99 + 17.99 | 37.98 USD |
| 37.98 × 0.80 | **30.38 USD** (30.384) |
| 22 h + 14 h | **36 horas** |

### La herramienta: `findCourses`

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

### Flujo de la variante A (sin herramientas)

```mermaid
flowchart LR
    Q["QUESTION"] --> G["generateText<br/>sin tools"]
    G --> R["Respuesta<br/>precios inventados<br/>o 'no tengo acceso'"]
```

### Flujo de la variante B (con herramientas)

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

| Opción | Valor | Por qué |
|--------|-------|---------|
| `tools` | `{ findCourses }` | La capacidad de consultar |
| `stopWhen` | `stepCountIs(6)` | **Circuit breaker**: el bucle tool → modelo no puede ser infinito |
| `instructions` | "No inventes precios, duraciones ni nombres de cursos. Consúltalos siempre con las herramientas disponibles." | Obliga a usar la herramienta |

> Sin `stopWhen`, el SDK haría **un solo step**: ejecutaría la herramienta pero el modelo nunca vería el resultado para redactar la respuesta.

### Ejecución típica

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

---

## 7. Palabras clave del patrón

### Conceptos

| Término | Qué significa | Dónde está en el código |
|---------|---------------|-------------------------|
| **Herramienta (tool)** | Función que el modelo puede pedir que se ejecute | `tool({ description, inputSchema, execute })` |
| **`description`** | Texto que le dice al modelo *para qué* y *cuándo* usar la herramienta. Es prompt | `findCourses.description` |
| **`inputSchema`** | Esquema Zod de los argumentos; el modelo debe respetarlo | `z.object({ text, level })` |
| **`execute`** | El código real que corre cuando el modelo llama a la tool | filtro sobre `COURSE_CATALOG` |
| **Tool call / tool result** | La petición del modelo y lo que devolvió `execute` | Traza `TOOL →` / `RESULT ←` |
| **Step (paso)** | Cada respuesta del modelo dentro de `generateText` | `createTracer` cuenta los steps |
| **Circuit breaker** | Límite de pasos para que el bucle no sea infinito | `stopWhen: stepCountIs(6)` |
| **Alucinación** | Afirmar con seguridad un dato falso | Resultado típico de la variante A |

### Frases clave que guían al modelo

| Frase (literal del código) | Dónde | Qué consigue |
|----------------------------|-------|--------------|
| *"Utilízala siempre antes de responder cualquier pregunta sobre cursos, precios, cantidad de alumnos."* | `description` de `findCourses` | Que el modelo **elija** la herramienta en vez de responder de memoria |
| *"No inventes precios, duraciones ni nombres de cursos."* | `instructions` | Prohíbe explícitamente la alucinación |
| *"Consúltalos siempre con las herramientas disponibles."* | `instructions` | Refuerza que la fuente de verdad es la tool |
| *"Texto a buscar en el título del curso."* | `.describe()` de `text` | Indica cómo rellenar el argumento |

## 8. En código (AI SDK v7)

```ts
const { text } = await generateText({
  model,
  prompt: QUESTION,
  tools: { findCourses },
  stopWhen: stepCountIs(6),                 // circuit breaker
  instructions: 'No inventes precios… Consúltalos siempre con las herramientas disponibles.',
  onStepEnd: tracer.onStepEnd,
});
```

## 9. Cuándo usarlo

| ✅ Úsalo cuando | ❌ No hace falta cuando |
|-----------------|-------------------------|
| La respuesta depende de datos privados, actuales o externos | El conocimiento general del modelo basta |
| Hay que calcular con precisión (puede añadirse una tool de cálculo) | La tarea es puramente creativa |
| Una consulta (o varias independientes) resuelven la pregunta | Cada consulta depende de la anterior → [ReAct](./04-react.md) |
| Las acciones son pocas y simples | Hay que repetir la misma acción decenas de veces → [CodeAct](./07-code-act.md) |

## 10. Ejercicios propuestos

1. Pregunta por "los cursos intermedios" y observa si el modelo usa el parámetro `level`.
2. Añade una tool `calculate` para que el descuento no lo calcule el modelo.
3. Quita la frase "Utilízala siempre…" de la `description` y compara si el modelo sigue llamando a la herramienta.
4. Baja `stepCountIs(6)` a `stepCountIs(1)` y observa qué pasa con la respuesta final.
