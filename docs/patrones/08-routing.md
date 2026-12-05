# Patrón 08 · Routing (enrutamiento a especialistas)

[← 07 CodeAct](./07-code-act.md) · [Índice](../README.md) · [Siguiente: 09 Orchestrator-Workers →](./09-orchestrator-workers.md)

| | |
|---|---|
| **Archivo** | `src/patterns/08-routing/multi-routing.ts` |
| **Menú** | `8` → `routingMain()` |
| **Variantes** | A) sin router (un operador único con todas las tools) · B) con router (clasificar → transferir) |
| **Juez programático** | ✅ `auditCalls(checks)` — ¿el departamento ejecutó la herramienta esperada? |

## 1. ¿Qué es el patrón Routing?

Routing permite que un sistema de IA **clasifique cada petición una sola vez** y la envíe al **especialista** adecuado. Un primer modelo (el *router*) solo decide "¿a quién le toca esto?", con un prompt mínimo y una salida estructurada. Después, el especialista atiende la petición con **sus** instrucciones y **sus** herramientas. El router no vuelve a intervenir.

> **En una línea:** clasificar → transferir → fin.

## 2. Una analogía

La **centralita telefónica** de una empresa. La operadora no resuelve tu problema: solo escucha la primera frase y te pasa con Ventas, Soporte o Facturación. Una vez transferida la llamada, cuelga.

## 3. ¿Qué problema resuelve?

- **Sin el patrón:** un único agente carga las instrucciones y las herramientas de **todos** los departamentos en cada llamada. Con 3 puede funcionar; con 30, el coste fijo por llamada se dispara y las instrucciones se mezclan.
- **Con el patrón:** cada llamada carga **solo** lo de un departamento. Con 30 departamentos, el coste por llamada **no cambia**.
- **Garantía estructural:** cada departamento tiene **una** herramienta y son **disjuntas**. Si una llamada llega al departamento equivocado, **no puede resolverse**: nadie allí tiene la herramienta. No es "probablemente falle", es imposible por construcción.

## 4. Diagrama sencillo

```mermaid
flowchart LR
    L["Llamada"] --> R{"Router<br/>¿qué departamento?"}
    R -->|"ventas"| V["Ventas<br/>sendCatalog"]
    R -->|"soporte"| S["Soporte<br/>openTicket"]
    R -->|"facturación"| F["Facturación<br/>resendInvoice"]
```

## 5. Caso práctico del laboratorio

**La situación:** la centralita de DevTalles recibe **6 llamadas**. Cada una tiene un departamento correcto (la "verdad" para el juez):

| # | Llamada | Departamento correcto |
|:-:|---------|-----------------------|
| 1 | "Quiero saber qué cursos tienen de Flutter y cuánto cuestan." | ventas |
| 2 | "No puedo entrar a mi cuenta, dice contraseña incorrecta." | soporte |
| 3 | "Necesito la factura de mi compra de agosto para mi contador." | facturación |
| 4 | "El video 14 del curso de NestJS no carga." | soporte |
| 5 | "¿Hacen descuento para un equipo de 10 personas?" | ventas |
| 6 | "Me cobraron dos veces el mismo curso." | facturación |

**Paso a paso con Routing (llamada #4):**

1. **Clasificar:** `classify()` envía la llamada al router con la lista de departamentos y sus descripciones. Devuelve `{ department: "soporte", reason: "problema de reproducción de video" }`.
2. **Transferir:** el código busca `DEPARTMENTS.soporte` y llama al modelo con **solo** sus instrucciones y su tool `openTicket`.
3. **Resolver:** el especialista abre el ticket (`TK-1234`) y responde.
4. **Juez:** `auditCalls` comprueba que en los `steps` aparece `openTicket`. Si el router se hubiera equivocado (p. ej. "ventas"), el especialista solo tendría `sendCatalog` y la llamada quedaría ✗.

## 6. Los casos: sin patrón vs con patrón

| Variante | Qué hace | Resultado típico | Por qué |
|----------|----------|------------------|---------|
| **A) Sin router** | Un operador con las instrucciones de los 3 departamentos y las 3 tools, `stopWhen(3)` | Puede acertar, pero con coste fijo alto | Cada llamada carga todo, se use o no |
| **B) Con router** | `classify` (salida estructurada, 0 tools) → especialista con 1 tool | 6 / 6 si clasifica bien | Cada llamada carga solo un departamento |

> 🔎 En `routingMain()` la variante A está **comentada** (`// const a = await withoutRouter();`). Descoméntala para comparar el coste.

---

## En detalle

### Los departamentos (`DEPARTMENTS`)

| Departamento | Descripción (la ve el router) | Herramienta (disjunta) |
|--------------|-------------------------------|------------------------|
| `ventas` | Cursos disponibles, precios, descuentos, promociones. | `sendCatalog({ interest })` |
| `soporte` | Problemas de acceso, videos que no cargan, errores de la plataforma. | `openTicket({ issue })` → `TK-xxxx` |
| `facturacion` | Facturas, cobros duplicados, comprobantes de pago. | `resendInvoice({ reason })` → `INV-xxxx` |

La `description` es lo **único** que el router sabe de cada departamento. Las `instructions` de cada departamento solo las ve el especialista.

### Secuencia de la variante B

```mermaid
sequenceDiagram
    autonumber
    participant C as Código
    participant R as Router
    participant E as Especialista

    C->>R: llamada + lista de departamentos<br/>Output.object({ department: z.enum, reason })
    R-->>C: { department: "soporte", reason }
    Note over C,R: El router termina aquí
    C->>E: instrucciones de soporte + tools { openTicket }
    E->>E: openTicket({ issue })
    E-->>C: "Ticket TK-1234 abierto"
    C->>C: auditCalls: ¿usó openTicket?
```

### El router: salida estructurada y `z.enum`

```ts
const { output } = await generateText({
  model,
  output: Output.object({
    schema: z.object({
      department: z.enum(names),                     // solo departamentos que existen
      reason: z.string().describe('Una frase del por qué'),
    }),
  }),
  instructions: 'Eres un centralista. Transfiere la llamada a UN solo departamento: …',
  prompt: callText,
});
```

`z.enum(names)` garantiza que el router **no puede inventar** un departamento: la salida siempre es una clave válida de `DEPARTMENTS`.

### El juez: `auditCalls`

Una llamada está resuelta **solo** si el departamento que la atendió ejecutó la herramienta esperada (`DEPARTMENTS[expected].expectedTool`). Como las tools son disjuntas, una transferencia equivocada **nunca** pasa esta prueba. Resultado: `"6/6"` en la columna `accuracy`.

### Coste: operador único vs router

| | Operador único (A) | Router (B) |
|---|---|---|
| Instrucciones por llamada | Las 3 juntas (`GENERALIST_INSTRUCTIONS`) | Solo las del departamento elegido |
| Tools por llamada | 3 | 1 |
| Llamadas al modelo por petición | 1 bucle | 1 clasificación + 1 especialista |
| Con 30 departamentos | El coste fijo se multiplica por 10 | El coste del especialista **no cambia** |

---

## 7. Palabras clave del patrón

### Conceptos

| Término | Qué significa | Dónde está en el código |
|---------|---------------|-------------------------|
| **Router / clasificador** | Modelo que decide a qué categoría va una petición, sin resolverla | `classify()` |
| **Especialista** | Agente con instrucciones y herramientas de un solo dominio | cada entrada de `DEPARTMENTS` |
| **Transferencia** | Pasar la petición al especialista; el router ya no participa | `DEPARTMENTS[decision.department]` |
| **Tools disjuntas** | Cada departamento tiene herramientas que ningún otro tiene | `sendCatalog` / `openTicket` / `resendInvoice` |
| **`z.enum` de categorías** | El router solo puede devolver categorías existentes | `department: z.enum(names)` |
| **Ground truth** | Respuesta correcta conocida, contra la que se audita | `CALLS[].expected` |
| **Coste fijo por llamada** | Lo que se envía al modelo en cada llamada (instrucciones + tools) | `GENERALIST_INSTRUCTIONS.length` |
| **Generalista** | Un único agente que lo hace todo | Variante A |

### Frases clave que guían al modelo

| Frase (literal del código) | Dónde | Qué consigue |
|----------------------------|-------|--------------|
| *"Eres un centralista. Transfiere la llamada a UN solo departamento:"* + lista `nombre: descripción` | `instructions` del router | Una única decisión, con las opciones a la vista |
| *"Una frase del por qué"* | `.describe()` de `reason` | Decisión explicable en la traza |
| *"Cursos disponibles, precios, descuentos, promociones."* (y las otras descripciones) | `DEPARTMENTS[].description` | Es lo que usa el router para clasificar: debe ser clara y distinta entre departamentos |
| *"Eres del departamento de soporte técnico de DevTalles. Abre un ticket con tu herramienta y devuelve su número."* | `instructions` del especialista | Rol acotado y acción concreta |
| *"Solo ventas." / "Solo facturación."* | `description` de las tools | Refuerza el dominio de cada herramienta |
| *"Eres el único operador de la centralita de DevTalles. Atiendes cualquier llamada."* | `GENERALIST_INSTRUCTIONS` (A) | El enfoque sin router, para comparar |

## 8. En código (AI SDK v7)

```ts
// 1 · Clasificar (una vez, sin tools)
const decision = await classify(call.text, categories, tracer);

// 2 · Transferir: el especialista solo ve lo suyo
const department = DEPARTMENTS[decision.department];
const { text, steps } = await generateText({
  model,
  instructions: department.instructions,
  prompt: call.text,
  tools: department.tools,
  stopWhen: stepCountIs(3),
});
```

## 9. Cuándo usarlo

| ✅ Úsalo cuando | ❌ No hace falta cuando |
|-----------------|-------------------------|
| Las peticiones caen en categorías claras y separadas | Hay una sola categoría |
| Cada categoría necesita instrucciones o herramientas distintas | Una misma petición necesita **varios** especialistas → [Orchestrator-Workers](./09-orchestrator-workers.md) |
| Quieres que el coste por llamada no crezca con el número de dominios | Las categorías se solapan mucho y el router dudaría siempre |

## 10. Ejercicios propuestos

1. Descomenta la variante A y compara `totalTokens` con la B.
2. Añade una llamada ambigua: *"Me cobraron dos veces y además no me carga el video"*. ¿Qué hace el router? (Pista: es el problema que resuelve el patrón 09.)
3. Añade un cuarto departamento (`certificados`) con su propia tool y comprueba que el coste de cada especialista no cambia.
4. Usa un modelo más pequeño y barato solo para `classify`.
