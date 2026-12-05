# Patrón 11 · Human-in-the-loop (intervención humana)

[← 10 Parallelization](./10-parallelization.md) · [Índice](../README.md) · [Siguiente: Comparativa →](../07-comparativa-de-patrones.md)

| | |
|---|---|
| **Archivo** | `src/patterns/11-human-loop/human-loop.ts` |
| **Menú** | `11` → `humanInTheLoopMain()` |
| **Variantes** | Una sola ejecución con **gate condicional**: el mismo reembolso se ejecuta solo o pide aprobación |
| **Registro** | `LEDGER`: los efectos irreversibles que ocurrieron y **quién** los aprobó |
| **Requisito** | Terminal **interactiva** (TTY): el programa se detiene y espera tu decisión por teclado |

## 1. ¿Qué es el patrón Human-in-the-loop?

Human-in-the-loop (HITL) permite que un agente de IA trabaje solo, pero que **una persona tenga la última palabra** en los puntos que importan. El agente **propone** una acción (p. ej. devolver dinero); si la acción está dentro de la política, se ejecuta sin más; si se sale, el programa **se pausa**, muestra a una persona todo lo necesario para decidir y continúa con su **aprobación o rechazo**.

La decisión de diseño **no es cómo pausar, sino CUÁNDO pausar**.

> **En una línea:** el agente propone → una regla decide si hace falta firma humana → la persona aprueba o rechaza → el agente continúa.

## 2. Una analogía

Un cajero de banco. Puede pagar pequeñas cantidades sin preguntar a nadie, pero si alguien quiere sacar una cantidad grande, **llama al supervisor** para que la firme. El cajero no se vuelve más listo: simplemente no tiene la última palabra en lo arriesgado.

## 3. ¿Qué problema resuelve?

- **Sin el patrón:** el agente ejecuta acciones **irreversibles** (devolver 299 USD) por su cuenta, o se inventa una política ("el plazo es de 24 horas") y lo deniega todo en texto.
- **Con el patrón:** el agente solo **propone**. Un gate de **código** decide si la acción necesita firma, y una persona autoriza o rechaza. Cada efecto queda registrado con quién lo aprobó.
- **El equilibrio:** si se pausa en **todo**, la persona vuelve a ser el cuello de botella y el agente deja de aportar. Por eso el gate es **condicional**.

## 4. Diagrama sencillo

```mermaid
flowchart LR
    A["Agente propone<br/>issueRefund"] --> G{"¿Dentro de<br/>30 días?"}
    G -->|"sí"| E["Se ejecuta solo"]
    G -->|"no"| H["⏸ Persona<br/>revisa"]
    H -->|"aprueba"| E
    H -->|"rechaza"| N["Agente informa<br/>al cliente"]
```

## 5. Caso práctico del laboratorio

**La situación:** el soporte de DevTalles tiene **dos tickets** en cola. Los dos piden un reembolso:

| Ticket | Cliente | Compra | Monto | Antigüedad | ¿Qué pasa? |
|--------|---------|--------|------:|:----------:|------------|
| TK-1 | ana@correo.com | Docker para desarrolladores (`P-1001`) | 17.99 USD | 5 días | Dentro de plazo → **se ejecuta solo** |
| TK-2 | luis@correo.com | Bundle Full Stack, 6 cursos (`P-2044`) | 299.00 USD | 180 días | Fuera de plazo → **gate: te pregunta** |

**Paso a paso:**

1. El agente lee la cola y, para cada ticket, llama a `findPurchase(email)` y luego a `issueRefund({ purchaseId, reason })`.
2. Para `P-1001` (5 días), la regla `TOOL_APPROVAL.issueRefund` devuelve `undefined` → se ejecuta sin preguntar. El `LEDGER` lo firma como *"política (automático)"*.
3. Para `P-2044` (180 días), la regla devuelve `'user-approval'` → el SDK **no ejecuta** la herramienta y devuelve una petición de aprobación.
4. El programa muestra el **panel de aprobación** (ticket, compra, monto, antigüedad, "Reversible: NO") y espera: `[1]` aprobar o `[2]` rechazar, más una nota.
5. Tu respuesta vuelve al modelo como `tool-approval-response`. Si apruebas, se ejecuta y el `LEDGER` lo firma como *"humano:consola"*; si rechazas, el agente **no reintenta** e informa al cliente.
6. Al final se imprime la respuesta, los reembolsos ejecutados y cuántos gates se abrieron.

## 6. Los casos: con y sin pausa

| Caso | Qué decide | Resultado | Firma en el `LEDGER` |
|------|-----------|-----------|----------------------|
| Compra dentro de plazo (`P-1001`) | La **política** (código) | Reembolso automático | `política (automático)` |
| Compra fuera de plazo (`P-2044`), apruebas | La **persona** | Reembolso ejecutado | `humano:consola` |
| Compra fuera de plazo (`P-2044`), rechazas | La **persona** | No hay reembolso; el agente informa al cliente | — |
| El modelo no llama a `issueRefund` | Nadie: no hubo nada que aprobar | El lab lo avisa: *"el gate nunca se probó"* | — |

> ⚠️ Este lab **necesita una terminal interactiva**. Sin TTY, `readline` respondería al instante y el gate sería decorativo, así que el programa lanza un error.

---

## En detalle

### La regla del gate: `TOOL_APPROVAL`

```ts
const TOOL_APPROVAL = {
  issueRefund: async ({ purchaseId }) => {
    const purchase = PURCHASES.find((item) => item.id === purchaseId);
    if (!purchase) return 'user-approval';                   // compra desconocida → humano
    return purchase.daysSincePurchase <= REFUND_WINDOW_DAYS  // 30 días
      ? undefined                                            // ejecuta sin preguntar
      : 'user-approval';                                     // frena y pregunta
  },
};
```

**Aquí se decide cuándo se pausa, y nada más.** El agente no cambia; cambia la condición que decide si hay que preguntar. Fíjate en que una compra **inexistente** también va al humano.

### Por qué el agente NO decide

> *"Si le dejas ese juicio, un modelo mediano se inventa la política ('el plazo es de 24 horas') y deniega TODO en texto, sin llamar nunca a la herramienta. Sin tool call no hay gate: el patrón desaparece sin que nada falle visiblemente."*

Por eso las instrucciones le quitan la autoridad de forma explícita: su trabajo es **proponer** la acción llamando a `issueRefund`; autorizarla es cosa del gate y de la persona.

### El bucle: cada gate parte el trabajo en dos llamadas

```mermaid
sequenceDiagram
    autonumber
    participant C as Código
    participant LLM as Agente
    participant G as TOOL_APPROVAL
    participant H as Persona

    C->>LLM: INBOX + tools + toolApproval
    LLM->>G: issueRefund(P-1001)
    G-->>LLM: undefined → se ejecuta
    LLM->>G: issueRefund(P-2044)
    G-->>C: 'user-approval' → tool-approval-request
    Note over C: generateText termina: el trabajo queda a medias
    C->>H: panel de aprobación
    H-->>C: [1] aprobar o [2] rechazar + nota
    C->>LLM: messages + tool-approval-response
    LLM-->>C: ejecuta o informa · respuesta final
```

El historial (`messages`) se conserva entre rondas con `result.responseMessages`. `MAX_ROUNDS = 6` actúa como *circuit breaker* manual del bucle de aprobaciones.

### Seguridad y trazabilidad

| Pieza | Para qué |
|-------|----------|
| `description: 'Devuelve el dinero de una compra. Irreversible.'` | El modelo sabe que la acción importa |
| `findPurchase` es de **solo lectura** | Consultar no necesita gate |
| `APPROVALS` (por `toolCallId`) | Saber quién aprobó cada llamada concreta |
| `LEDGER` | Registro de los efectos irreversibles **que sí ocurrieron** |
| Comprobación de `process.stdin.isTTY` | Evita un gate "decorativo" que se aprueba solo |
| Aviso si `gates === 0 && LEDGER.length === 0` | Detecta que el modelo resolvió en texto y el gate nunca se probó |

---

## 7. Palabras clave del patrón

### Conceptos

| Término | Qué significa | Dónde está en el código |
|---------|---------------|-------------------------|
| **Gate condicional** | Pausa que solo se activa cuando la acción se sale de la política | `TOOL_APPROVAL.issueRefund` |
| **Aprobación humana** | Una persona autoriza o rechaza una acción concreta | `review()` + panel en consola |
| **`toolApproval`** | Opción de `generateText` que decide, por herramienta, si hace falta aprobación | `toolApproval: TOOL_APPROVAL` |
| **`'user-approval'`** | Lo que devuelve la regla para pedir firma humana (`undefined` = ejecutar) | Retorno de `TOOL_APPROVAL` |
| **`tool-approval-request`** | Parte del resultado que indica que una tool espera aprobación | `result.content` |
| **`ToolApprovalResponse`** | La decisión humana que se devuelve al modelo | `{ approvalId, approved, reason }` |
| **Acción irreversible** | Efecto que no se puede deshacer (devolver dinero) | `issueRefund` |
| **Libro mayor (ledger)** | Registro de efectos ejecutados y de quién los aprobó | `LEDGER` |
| **Política** | La regla de negocio que separa lo automático de lo que necesita firma | `REFUND_WINDOW_DAYS = 30` |
| **Cuello de botella humano** | Pausar en todo hace que la persona frene el sistema | Conclusión del lab |

### Frases clave que guían al modelo

| Frase (literal del código) | Dónde | Qué consigue |
|----------------------------|-------|--------------|
| *"NO tienes autoridad para decidir si un reembolso procede."* | `SUPPORT_INSTRUCTIONS` | El agente no juzga: propone |
| *"NO existen plazos ni políticas que tú conozcas: no los inventes."* | `SUPPORT_INSTRUCTIONS` | Evita que invente una política y deniegue en texto |
| *"Para toda solicitud de reembolso DEBES llamar a issueRefund. Proponer la acción es tu trabajo; autorizarla no."* | `SUPPORT_INSTRUCTIONS` | Garantiza que haya tool call (sin ella no hay gate) |
| *"Si una acción NO es aprobada, no la reintentes: informa al cliente."* | `SUPPORT_INSTRUCTIONS` | Evita reintentos en bucle tras un rechazo |
| *"Atiende TODOS los tickets de la cola y menciona el ID de cada uno en tu respuesta final."* | `SUPPORT_INSTRUCTIONS` | Ningún ticket se queda sin atender |
| *"Devuelve el dinero de una compra. Irreversible."* | `description` de `issueRefund` | Señala el riesgo de la acción |
| *"Consulta la compra asociada a un correo. Solo lectura."* | `description` de `findPurchase` | Distingue consultar de actuar |

## 8. En código (AI SDK v7)

```ts
const result = await generateText({
  model,
  messages,
  tools: { findPurchase, issueRefund },
  toolApproval: TOOL_APPROVAL,           // aquí se decide CUÁNDO pausar
  instructions: SUPPORT_INSTRUCTIONS,
  stopWhen: stepCountIs(8),
});
messages.push(...result.responseMessages);

const requests = result.content.filter(
  (part) => part.type === 'tool-approval-request' && !part.isAutomatic
);
// …por cada request: review() en consola y se responde con
// { type: 'tool-approval-response', approvalId, approved, reason }
messages.push({ role: 'tool', content: approvals });
```

## 9. Cuándo usarlo

| ✅ Úsalo cuando | ❌ No hace falta cuando |
|-----------------|-------------------------|
| Hay acciones irreversibles o caras (dinero, borrados, envíos) | Las acciones son de solo lectura |
| Existe una política clara que separa lo rutinario de lo excepcional | Todas las acciones son de bajo riesgo |
| Hace falta trazabilidad de quién aprobó qué | Pausarías en todo: el humano sería el cuello de botella |

HITL es una **capa** que se puede añadir a cualquier patrón con herramientas ([Tool use](./01-tool-use.md), [ReAct](./04-react.md), [Orchestrator-Workers](./09-orchestrator-workers.md)…).

## 10. Ejercicios propuestos

1. Ejecuta el lab dos veces: aprueba el reembolso de `P-2044` en una y recházalo en la otra. Compara el `LEDGER` y la respuesta al cliente.
2. Cambia `REFUND_WINDOW_DAYS` a `3`. ¿Cuántos gates se abren ahora?
3. Quita la regla *"NO tienes autoridad para decidir…"* y comprueba si el modelo sigue llamando a `issueRefund`.
4. Añade un tercer ticket con un correo sin compras y observa qué hace la regla con una compra inexistente.
