# Patrón 07 · CodeAct (acciones como código)

[← 06 Plan-and-Execute](./06-plan-and-execute.md) · [Índice](../README.md) · [Siguiente: 08 Routing →](./08-routing.md)

| | |
|---|---|
| **Archivo** | `src/patterns/07-code-act/code-act.ts` |
| **Menú** | `7` → `codeActMain()` |
| **Variantes** | A) sin CodeAct (herramientas atómicas en JSON) · B) con CodeAct (el modelo escribe un programa) |
| **Juez programático** | ✅ `auditPlan(plan)` — 5 verificaciones |
| **Origen** | Wang et al., 2024 — *"Executable Code Actions Elicit Better LLM Agents"* |

## 1. ¿Qué es el patrón CodeAct?

CodeAct permite que un agente de IA **actúe escribiendo código** en lugar de pedir herramientas una a una. En [Tool use](./01-tool-use.md) cada acción es un JSON (*nombre de herramienta + argumentos*): no tiene `for`, ni `if`, ni variables. En CodeAct la acción es **un programa** que se ejecuta en un *sandbox*: un solo paso puede recorrer cientos de datos, filtrar, ordenar y sumar.

> **En una línea:** en vez de "dame el siguiente dato" ×30, el modelo escribe el algoritmo y el intérprete lo ejecuta en un paso.

## 2. Una analogía

Pedirle a alguien que ordene una hoja de cálculo **dictándole celda por celda** ("mueve esta fila… ahora esta otra…") frente a escribirle **una fórmula** que lo hace todo. La fórmula no se cansa, no se olvida de ninguna fila y no se equivoca al restar.

## 3. ¿Qué problema resuelve?

- **Sin el patrón:** cada elemento cuesta un viaje al modelo (un *step*). Con muchos datos se agota el presupuesto de pasos y el modelo **no puede terminar**.
- **Con el patrón:** el bucle, las cuentas y el orden viven en el **intérprete**, no en la cabeza del modelo. Doce elementos o mil, el coste de razonar es el mismo.
- **El precio:** ejecutar código que escribe un modelo es peligroso. Sin aislamiento real, *"CodeAct no es un patrón agéntico, es una vulnerabilidad de ejecución remota con buenas intenciones"*.

## 4. Diagrama sencillo

```mermaid
flowchart LR
    M["Modelo<br/>escribe un programa"] --> S["Sandbox<br/>ejecuta el código"]
    S --> J{"¿Plan válido?<br/>juez de código"}
    J -->|"no: falla X"| M
    J -->|"sí"| R["Plan final"]
```

## 5. Caso práctico del laboratorio

**La situación:** se han fugado **12 villanos** y hay **5 héroes**. Cada villano solo cae ante una especialidad (`counteredBy`), cada operación consume **2 horas** y cada héroe tiene un límite de horas. La capacidad total es de **11 operaciones para 12 villanos**: a propósito, **siempre sobra al menos uno**, que debe ir a la lista `unhandled`.

| Héroe | Especialidad | Horas | Operaciones |
|-------|--------------|:----:|:---:|
| Antorcha Humana | fuego | 6 | 3 |
| Green Lantern | luz | 4 | 2 |
| Iron Man | tecnología | 6 | 3 |
| Jean Grey | telequinesis | 4 | 2 |
| Superman | fuego \| luz | 2 | 1 |

**Paso a paso con CodeAct:**

1. El modelo recibe la misión y una sola herramienta, `runCode`, que ejecuta JavaScript con los datos ya cargados en `db` (`db.villains`, `db.heroes`, `db.hoursPerOperation`).
2. Escribe **un programa** que ordena por amenaza, empareja especialidades, descuenta horas y devuelve `{ assignments, unhandled }`.
3. El sandbox lo ejecuta (`node:vm`, timeout de 1 s) y la herramienta pasa el resultado por el juez `auditPlan`.
4. Si falla algún check, la herramienta devuelve `failedChecks` y una pista (*"Inspecciona los datos reales… haz un `return db.villains[0]`"*), y el modelo corrige su código.
5. Con un plan válido, el juez da 5 / 5.

## 6. Los casos: sin patrón vs con patrón

| Variante | Qué hace | Resultado típico | Por qué |
|----------|----------|------------------|---------|
| **A) Sin CodeAct** | Tools atómicas: `getNextVillain(cursor)`, `getNextHero(cursor)`, `assignHero(...)`, con un presupuesto de **10 pasos** | **No puede terminar** | Solo enumerar los 12 villanos con cursor ya consume 12 pasos; hacen falta unos 30 |
| **B) Con CodeAct** | Una tool `runCode`, `stopWhen(6)` | Plan completo y válido en 1–2 pasos | El bucle lo ejecuta el intérprete |

> 🔎 En `codeActMain()` la variante A está **comentada** (`// const a = await withoutCodeAct();`). Descoméntala (y su fila en `console.table`) para ver la comparación.

---

## En detalle

### Por qué A es imposible

`getNextVillain` solo deja avanzar **de uno en uno** con el cursor que devolvió la llamada anterior. No se pueden hacer llamadas en paralelo ni saltar al villano 7. Con 12 villanos + 5 héroes + 12 asignaciones ≈ **30 pasos mínimos** y un presupuesto de `STEP_BUDGET = 10`, no falla "a veces": es **matemáticamente imposible**.

```mermaid
flowchart LR
    S["start"] --> V1["getNextVillain<br/>vln-1"] --> V2["getNextVillain<br/>vln-2"] --> D["…"] --> X["paso 10<br/>❌ presupuesto agotado"]
```

### La herramienta `runCode` (variante B)

```mermaid
sequenceDiagram
    autonumber
    participant LLM as Modelo
    participant T as runCode
    participant VM as Sandbox node:vm
    participant J as auditPlan

    LLM->>T: runCode con el programa completo
    T->>VM: runInSandbox(extractCode(code))
    VM-->>T: { ok, value, logs }
    T->>J: auditPlan(value)
    J-->>T: checks fallidos
    alt hay fallos
        T-->>LLM: ok false + failedChecks + hint
        LLM->>T: código corregido
    else plan válido
        T-->>LLM: ok true · "Plan válido."
    end
```

Detalles del sandbox (`runInSandbox`):

| Medida | Para qué |
|--------|----------|
| `deepFreeze` de `db` | El código no puede modificar los datos reales |
| `structuredClone` | El sandbox recibe una copia, no las referencias originales |
| `console.log` capturado en `logs` | El modelo puede depurar sin acceso a la consola real |
| `timeout: 1_000` | Corta los bucles infinitos |
| Envoltorio `(function () { … })()` | Permite que el código use `return` |
| `extractCode` | Quita los bloques ```` ```js ```` que a veces añade el modelo |

### El juez: `auditPlan`

| # | Check | Verificación |
|:-:|-------|--------------|
| 1 | Cobertura | Los 12 villanos, sin repetir ni inventar (asignados + `unhandled`) |
| 2 | Especialidad | `counteredBy` del villano está entre las especialidades del héroe |
| 3 | Presupuesto | `villanos × 2 ≤ availableHours` por héroe |
| 4 | Orden | Cada grupo ordenado por amenaza ascendente |
| 5 | Urgencia | Las amenazas 1–3 están **asignadas** |

> *"SIN ESTA GUARDA EL JUEZ MIENTE."* Un plan vacío cumple "nadie excede sus horas" por vacuidad. Por eso los checks 2–4 exigen `hasWork`, y el 5 exige **presencia** en las asignaciones, no solo ausencia en `unhandled`.

### El precio: `node:vm` no es seguridad

`node:vm` aísla el **ámbito**, no el **proceso**; la propia documentación de Node dice que no es un mecanismo de seguridad. El archivo incluye cuatro sondas (`SANDBOX_PROBES`) para comprobar qué contiene el sandbox:

| Sonda | Código | Esperado |
|-------|--------|----------|
| Bucle infinito | `while (true) {}` | Corta por timeout ✅ |
| Acceso a `require` | `return typeof require;` | `"undefined"` ✅ |
| Acceso a `process` | `return typeof process;` | `"undefined"` ✅ |
| Salto de realm | `globalThis.constructor.constructor('return process')()` | ❌ **escapa**: llega al `process` real |

> ℹ️ `SANDBOX_PROBES` está definido, pero `codeActMain()` todavía no lo ejecuta. En producción: un worker aislado, un contenedor efímero sin red o un runtime como `isolated-vm` / Deno con permisos denegados por defecto.

---

## 7. Palabras clave del patrón

### Conceptos

| Término | Qué significa | Dónde está en el código |
|---------|---------------|-------------------------|
| **Acción como código** | La acción del modelo es un programa, no un JSON | `runCode({ code })` |
| **Herramienta atómica** | Tool que hace una sola cosa mínima por llamada | `getNextVillain`, `getNextHero`, `assignHero` |
| **Cursor** | Marcador para pedir el siguiente elemento; obliga a ir de uno en uno | `nextCursor: 'vln-3'` |
| **Presupuesto de pasos** | Máximo de steps permitidos | `STEP_BUDGET = 10`, `stepCountIs(6)` |
| **Sandbox** | Entorno aislado donde se ejecuta el código del modelo | `runInSandbox()` con `node:vm` |
| **Timeout** | Tiempo máximo de ejecución del código | `timeout: 1_000` |
| **`db` congelado** | Datos reales de solo lectura dentro del sandbox | `deepFreeze({ villains, heroes, … })` |
| **`failedChecks` / `hint`** | Retroalimentación del juez para que el modelo corrija su código | retorno de `runCode` |
| **Escape de realm** | Salir del contexto de `vm` y alcanzar el proceso real | Cuarta sonda de `SANDBOX_PROBES` |

### Frases clave que guían al modelo

| Frase (literal del código) | Dónde | Qué consigue |
|----------------------------|-------|--------------|
| *"No razones el reparto villano a villano: escribe el algoritmo y deja que el sandbox lo ejecute."* | `instructions` de B | Mueve el bucle del modelo al intérprete |
| *"Los datos REALES ya están en `db` dentro del sandbox: nunca declares villanos ni héroes de prueba"* | `instructions` de B | Evita que invente datos de ejemplo |
| *"si dudas de la forma de un registro, inspecciónalo con un return."* | `instructions` de B | Explorar los datos antes de asumir |
| *"Si la herramienta reporta failedChecks, tu código tiene un bug: corrígelo y vuelve a ejecutar. No justifiques el resultado."* | `instructions` de B | Ciclo de corrección en vez de excusas |
| *"Usa `return` para devolver el resultado. Sin await, sin require, sin acceso a red ni a ficheros."* | `description` de `runCode` | Define el contrato del sandbox |
| *"Escribe UN único programa que resuelva todo el operativo y retorne exactamente este objeto: { assignments, unhandled }"* | `prompt` de B | Forma exacta de la salida, verificable |
| *"Recorre TODOS los villanos y TODOS los héroes con las herramientas antes de asignar."* | `instructions` de A | Hace visible el coste de iterar en JSON |

## 8. En código (AI SDK v7)

```ts
const runCode = tool({
  description: 'Ejecuta código JavaScript en un sandbox y devuelve lo que retornes. …',
  inputSchema: z.object({ code: z.string().describe('Código JavaScript. Debe de terminar con un return.') }),
  execute: async ({ code }) => {
    const result = runInSandbox(extractCode(code));         // node:vm + timeout
    const failed = auditPlan(result.value as Plan).filter((c) => !c.passed);
    return { ok: failed.length === 0, value: result.value, failedChecks: failed.map((c) => c.label) };
  },
});

await generateText({
  model,
  prompt: MISSION + '\n\nEscribe UN único programa que resuelva todo el operativo…',
  tools: { runCode },
  stopWhen: stepCountIs(6),
  instructions: 'No razones el reparto villano a villano: escribe el algoritmo…',
});
```

## 9. Cuándo usarlo

| ✅ Úsalo cuando | ❌ No hace falta cuando |
|-----------------|-------------------------|
| Hay que iterar, filtrar o calcular sobre muchos datos | Son pocas acciones simples → [Tool use](./01-tool-use.md) |
| La lógica es algorítmica (ordenar, repartir, sumar) | La tarea es de lenguaje (redactar, resumir) |
| Puedes ejecutar el código en un entorno **realmente aislado** | No tienes aislamiento real: no ejecutes código del modelo |

## 10. Ejercicios propuestos

1. Descomenta la variante A en `codeActMain()` y comprueba que se queda sin pasos.
2. Ejecuta las cuatro `SANDBOX_PROBES` con `runInSandbox` y comprueba qué sonda escapa.
3. Añade un villano 13 y comprueba que el programa del modelo sigue funcionando sin cambiar el prompt.
4. Sustituye `node:vm` por un `Worker` con `resourceLimits` y sin acceso a `process`.
