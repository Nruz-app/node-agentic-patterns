# Patrón 09 · Orchestrator-Workers (orquestador y trabajadores)

[← 08 Routing](./08-routing.md) · [Índice](../README.md) · [Siguiente: 10 Parallelization →](./10-parallelization.md)

| | |
|---|---|
| **Archivo** | `src/patterns/09-orchestrator/orchestrator.ts` |
| **Menú** | `9` → `orchestratorWorkersMain()` |
| **Variantes** | A) router (el patrón 08) · B) orquestador cuyas herramientas son los workers |
| **Juez programático** | ✅ `auditAnswer(text)` — 3 verificaciones (un identificador por departamento) |

## 1. ¿Qué es el patrón Orchestrator-Workers?

Orchestrator-Workers permite que un agente de IA resuelva una petición que **necesita a varios especialistas a la vez**. Un agente **orquestador** recibe la petición, la divide en partes, **delega** cada parte en un *worker* (otro agente especializado), **ve lo que vuelve** y, cuando todo está resuelto, redacta **una sola respuesta** integrando los resultados.

A diferencia del router, el orquestador **no se retira**: es un único bucle agéntico que mantiene el control hasta que él mismo decide que terminó.

> **En una línea:** dividir → delegar a varios → recoger resultados → integrar.

## 2. Una analogía

Un **jefe de obra**. El cliente pide "arreglar la cocina": el jefe llama al fontanero, al electricista y al pintor, comprueba lo que hizo cada uno y entrega al cliente un único informe. La operadora de la centralita (el router) solo podría pasar al cliente con **uno** de ellos.

## 3. ¿Qué problema resuelve?

- **Sin el patrón (router):** transfiere la llamada a **un** departamento con **una** herramienta. Si la petición tiene tres partes, como mucho resuelve **1 de 3**. No es mala suerte: es aritmética.
- **Con el patrón:** el orquestador puede delegar a **varios** departamentos en la misma conversación, y luego junta las piezas.
- **El precio:** es el más caro de los patrones multi-agente (un bucle del orquestador + un bucle por cada worker).

## 4. Diagrama sencillo

```mermaid
flowchart LR
    C["Petición<br/>con 3 partes"] --> O["Orquestador"]
    O -->|"delega"| W1["Worker<br/>Facturación"]
    O -->|"delega"| W2["Worker<br/>Soporte"]
    O -->|"delega"| W3["Worker<br/>Ventas"]
    W1 -->|"INV-…"| O
    W2 -->|"TK-…"| O
    W3 -->|"CAT-…"| O
    O --> R["Una respuesta<br/>integrada"]
```

## 5. Caso práctico del laboratorio

**La situación:** la misma centralita de DevTalles del lab 08, pero entra **una sola llamada que necesita a los tres departamentos**:

> *"Me cobraron dos veces el curso de NestJS, necesito la factura corregida. Además no puedo entrar a mi cuenta, dice contraseña incorrecta. Y ya que estoy: ¿tienen descuento si cambio al curso de Flutter?"*

Cada herramienta devuelve un identificador que **solo existe si se ejecutó**: `INV-####` (facturación), `TK-####` (soporte) y `CAT-####` (ventas). Si los tres aparecen en la respuesta final, los tres departamentos trabajaron **y** su resultado llegó al cliente.

**Paso a paso con el orquestador:**

1. El orquestador lee la llamada y detecta tres partes.
2. Llama a `delegateToFacturacion({ task: "Corregir factura por cobro duplicado de NestJS" })` → el worker de facturación ejecuta `resendInvoice` → `INV-4821`.
3. Llama a `delegateToSoporte(...)` → `openTicket` → `TK-7310`.
4. Llama a `delegateToVentas(...)` → `sendCatalog` → `CAT-1957`.
5. Con los tres resultados, redacta **una** respuesta al cliente (máximo 120 palabras) conservando los identificadores.
6. El juez busca `INV-`, `TK-` y `CAT-` en el texto → 3 / 3.

## 6. Los casos: sin patrón vs con patrón

| Variante | Qué hace | Resultado típico | Por qué |
|----------|----------|------------------|---------|
| **A) Router** | Clasifica la llamada en **un** departamento y transfiere | **1 / 3** | Las otras dos partes no las ve nadie, y el router ya no está para darse cuenta |
| **B) Orquestador** | Un agente con 3 tools `delegateTo…`, `stopWhen(8)` | **3 / 3** | Delega a varios y mantiene el control hasta integrar |

---

## En detalle

### Router vs orquestador

| | Router (08) | Orquestador (09) |
|---|---|---|
| Llamadas del "jefe" al modelo | 1 (clasificar) | Un bucle hasta que decide terminar |
| Departamentos por petición | 1 | Los que hagan falta |
| ¿Ve los resultados de los especialistas? | No | Sí |
| ¿Quién redacta la respuesta final? | El especialista | El orquestador, integrando todo |
| Coste | Bajo | El más alto de los multi-agente |

### El truco: cada herramienta es un agente completo

```ts
function delegateTo(department: Department, tracer) {
  const config = DEPARTMENTS[department];
  return tool({
    description: `Delega una tarea al departamento de ${department}: ${config.description}`,
    inputSchema: z.object({
      task: z.string().describe('Instrucción concreta para el departamento. En una frase. '),
    }),
    execute: async ({ task }) => {
      const result = await runWorker(department, task, tracer); // otro generateText con SU tool
      return { department, result };
    },
  });
}
```

Para el orquestador, un departamento es "una herramienta más". Por dentro, esa herramienta ejecuta `runWorker`, que es otro `generateText` con las instrucciones y la tool de ese departamento. Todos comparten el mismo `tracer`, así que la tabla final suma el coste de todo el flujo.

### Secuencia de la variante B

```mermaid
sequenceDiagram
    autonumber
    participant O as Orquestador
    participant F as Worker facturación
    participant S as Worker soporte
    participant V as Worker ventas

    O->>F: delegateToFacturacion({ task })
    F->>F: resendInvoice → INV-4821
    F-->>O: { department, result }
    O->>S: delegateToSoporte({ task })
    S->>S: openTicket → TK-7310
    S-->>O: { department, result }
    O->>V: delegateToVentas({ task })
    V->>V: sendCatalog → CAT-1957
    V-->>O: { department, result }
    Note over O: Todo resuelto → integra
    O-->>O: Respuesta final con INV, TK y CAT
```

### El juez: `auditAnswer`

| Check | Verificación |
|-------|--------------|
| Facturación | `/INV-\d{4}/` en la respuesta final |
| Soporte | `/TK-\d{4}/` |
| Ventas | `/CAT-\d{4}/` |

Comprobar los identificadores en el **texto final** (no solo en los `steps`) demuestra dos cosas: el worker trabajó **y** su resultado no se perdió al integrar.

---

## 7. Palabras clave del patrón

### Conceptos

| Término | Qué significa | Dónde está en el código |
|---------|---------------|-------------------------|
| **Orquestador** | Agente que reparte el trabajo, ve los resultados e integra la respuesta | `withOrchestrator()` |
| **Worker (trabajador)** | Agente especialista que resuelve una parte | `runWorker(department, task)` |
| **Delegar** | Pasar una subtarea concreta a un worker | tools `delegateToVentas`, `delegateToSoporte`, `delegateToFacturacion` |
| **Agente como herramienta** | Una tool cuyo `execute` es otro agente | `delegateTo()` |
| **Petición compuesta** | Una petición que necesita varios especialistas | `COMPOUND_CALL` |
| **Integración** | Redactar una sola respuesta con todos los resultados | Último paso del orquestador |
| **Identificador como prueba** | Un valor que solo existe si la tool se ejecutó | `INV-`, `TK-`, `CAT-` |
| **Mantener el control** | El orquestador no sale de su bucle hasta decidir que terminó | `stopWhen: stepCountIs(8)` |

### Frases clave que guían al modelo

| Frase (literal del código) | Dónde | Qué consigue |
|----------------------------|-------|--------------|
| *"No atiendes al cliente directamente: delega cada parte de la llamada al departamento correspondiente con tus herramientas."* | `instructions` del orquestador | Separa supervisar de resolver |
| *"Puedes delegar a varios."* | `instructions` del orquestador | Permite repartir (la diferencia con el router) |
| *"Cuando todo esté resuelto, redacta UNA sola respuesta al cliente integrando los resultados"* | `instructions` del orquestador | Condición de cierre + integración |
| *"conservando los identificadores exactos (facturas, tickets, catálogos)."* | `instructions` del orquestador | Que los resultados lleguen al cliente (y al juez) |
| *"Instrucción concreta para el departamento. En una frase."* | `.describe()` de `task` | Subtareas pequeñas y claras para cada worker |
| *"Delega una tarea al departamento de X: <descripción>"* | `description` de cada `delegateTo` | El orquestador sabe qué cubre cada worker |
| *"confirma en una frase citando el identificador."* | `instructions` del worker de ventas | El worker devuelve la prueba |

## 8. En código (AI SDK v7)

```ts
const { text } = await generateText({
  model,
  instructions: 'Eres el supervisor de la centralita… delega cada parte… Puedes delegar a varios…',
  prompt: COMPOUND_CALL,
  tools: {
    delegateToVentas: delegateTo('ventas', tracer),
    delegateToSoporte: delegateTo('soporte', tracer),
    delegateToFacturacion: delegateTo('facturacion', tracer),
  },
  stopWhen: stepCountIs(8),
});
```

## 9. Cuándo usarlo

| ✅ Úsalo cuando | ❌ No hace falta cuando |
|-----------------|-------------------------|
| Una petición necesita varios especialistas | Cabe en un solo especialista → [Routing](./08-routing.md) |
| No sabes de antemano qué subtareas habrá | Las subtareas son fijas e independientes → [Parallelization](./10-parallelization.md) |
| Hay que integrar los resultados en una respuesta | El coste importa más que cubrir todas las partes |

## 10. Ejercicios propuestos

1. Quita *"Puedes delegar a varios."* de las instrucciones. ¿Sigue delegando a los tres?
2. Baja `stepCountIs(8)` a `2`. ¿Cuántas partes llegan a resolverse?
3. Cambia la llamada para que solo necesite un departamento y compara el coste del orquestador con el del router.
4. Haz que un worker devuelva un error y comprueba si el orquestador lo menciona en la respuesta.
