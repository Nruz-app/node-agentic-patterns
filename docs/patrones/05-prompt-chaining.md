# Patrón 05 · Prompt chaining (encadenamiento de prompts)

[← 04 ReAct](./04-react.md) · [Índice](../README.md) · [Siguiente: 06 Plan-and-Execute →](./06-plan-and-execute.md)

| | |
|---|---|
| **Archivo** | `src/patterns/05-prompt-chaining/prompt-chaining.ts` |
| **Menú** | `5` → `promptChainingMain()` |
| **Variantes** | A) sin cadena · B) con cadena (gate + reintentos + fallback) · C) bucle sin tope (riesgo) |
| **Juez programático** | ✅ `auditAnnouncement(text)` — 7 verificaciones |

## 1. ¿Qué es el patrón Prompt chaining?

Prompt chaining permite que un agente de IA cumpla un requisito **de forma garantizada** dividiendo la tarea en **eslabones** (la salida de uno es la entrada del siguiente) y poniendo entre ellos **gates**: comprobaciones hechas con **código**, no con el modelo. Si el gate falla, el siguiente eslabón corrige sabiendo *exactamente* qué falló; si se agotan los reintentos, un **fallback** de código cierra el caso.

> **En una línea:** modelo escribe → código verifica → modelo corrige con datos exactos → (si no lo logra) código garantiza.

```
Eslabón 1 (modelo) → escribe el anuncio borrador
Gate      (código) → ¿cabe en 280 caracteres?
Eslabón 2 (modelo) → recorta, sabiendo cuánto le sobra
```

## 2. Una analogía

Una línea de montaje con **control de calidad** entre estaciones. El operario arma la pieza; una báscula (que no se equivoca) la pesa y le dice "sobran 12 gramos". Si tras varios intentos no lo consigue, una máquina recorta lo que sobra.

## 3. ¿Qué problema resuelve?

- **Sin el patrón:** el requisito está en el prompt, pero el modelo **no sabe contar caracteres** (ve tokens, no letras). A veces acierta, a veces no.
- **Con el patrón:** `text.length` nunca se equivoca. El gate dice **cuánto** sobra o falta, el modelo corrige con ese número y, si no basta, el `slice` lo garantiza.

> *"El modelo NO SABE contar caracteres. No es un problema de prompt: ve tokens, no letras. Y `text.length` nunca se equivoca. Esa asimetría es el patrón entero: la cadena no MEJORA el resultado, lo GARANTIZA."*

## 4. Diagrama sencillo

```mermaid
flowchart LR
    E1["Eslabón 1<br/>modelo escribe"] --> G{"Gate<br/>código: ¿240-280?"}
    G -->|"sí"| OK["Anuncio final"]
    G -->|"no: sobran N"| E2["Eslabón 2<br/>modelo corrige"]
    E2 --> G
    G -->|"4 intentos agotados"| FB["Fallback<br/>slice en código"]
    FB --> OK
```

## 5. Caso práctico del laboratorio

**La situación:** hay que publicar en X (Twitter) el anuncio del curso *"Patrones de diseño agéntico: Respuestas efectivas a desafíos"* (18 h, 34.99 USD, con enlace). Debe tener **entre 240 y 280 caracteres**, incluir título exacto, precio y enlace, y no llevar markdown ni emojis. Solo el título y el enlace ya ocupan unos 120 caracteres.

**Paso a paso con Prompt chaining:**

1. **Eslabón 1:** `writeAnnouncement` escribe el borrador (p. ej. 312 caracteres).
2. **Gate:** `lengthGate` mide con `text.length` → *"El anuncio tiene 312 caracteres. Te sobran 32. Recórtalo a 280 o menos SIN eliminar el título exacto, el precio ni el enlace."*
3. **Eslabón 2:** `updateAnnouncement` recibe el anuncio, el PROBLEMA exacto y el prompt original, y corrige.
4. Vuelve al gate. Máximo `MAX_RETRIES = 4` intentos.
5. **Fallback:** si aún sobra, el código hace `slice(0, 277) + "..."`.
6. El juez `auditAnnouncement` puntúa el resultado (0–7).

## 6. Los casos: sin patrón vs con patrón

| Variante | Qué hace | Resultado típico | Por qué |
|----------|----------|------------------|---------|
| **A) Sin cadena** | Una llamada con el requisito en el prompt | Se pasa o se queda corto; 4–6 / 7 | El modelo no cuenta caracteres |
| **B) Con cadena** | Borrador → gate → corrección (máx. 4) → fallback | Dentro del límite; 6–7 / 7 | El código mide y garantiza |
| **C) Bucle sin tope** | Corrige hasta pasar los 7 checks, sin fallback (tope de seguridad 10) | Ronda: arregla una cosa y rompe otra | Sin techo ni salida determinista no converge |

---

## En detalle

### El encargo

Anuncio de lanzamiento para X (Twitter) del curso:

| Campo | Valor |
|-------|-------|
| Título | `Patrones de diseño agéntico: Respuestas efectivas a desafíos` |
| Duración | 18 horas |
| Precio | 34.99 USD |
| Enlace | `https://cursos.devtalles.com/cursos/patrones-diseno-agentico` |

Requisitos del `BRIEF`: **entre 240 y 280 caracteres** (`MIN_CHARS = MAX_CHARS - 40`), título exacto, precio, enlace, tono directo, **sin markdown, sin emojis**, sin sobrevender, solo el texto.

> Título + enlace ya suman ~120 caracteres: el margen real para el resto es pequeño.

### El gate: `lengthGate(text)`

```ts
function lengthGate(text: string): string | undefined {
  if (text.length > MAX_CHARS)
    return `El anuncio tiene ${text.length} caracteres. Te sobran ${text.length - MAX_CHARS}. ...`;
  if (text.length < MIN_CHARS)
    return `... te faltan ${MIN_CHARS - text.length} para el mínimo de ${MIN_CHARS}. ...`;
  return undefined; // pasa
}
```

> *"Un buen gate no dice solo que no. Dice cuánto."* Devuelve el **excedente o el faltante exacto**, no un vago "hazlo más corto".

### El juez: `auditAnnouncement(text)`

| # | Check | Verificación |
|:-:|-------|--------------|
| 1 | ≤ 280 caracteres | `text.length <= 280` |
| 2 | ≥ 240 caracteres | `text.length >= 240` |
| 3 | Título exacto | `text.includes(COURSE.title)` |
| 4 | Precio | `/34[.,]99/` |
| 5 | Enlace | `text.includes(COURSE.url)` |
| 6 | Sin markdown | `!/[#*_\`]/` |
| 7 | Sin emojis | rangos Unicode de emojis |

### Los eslabones

| Función | Rol | Prompt |
|---------|-----|--------|
| `writeAnnouncement(tracer)` | Eslabón 1: borrador | `BRIEF` + `WRITER_INSTRUCTIONS` |
| `updateAnnouncement(text, feedback, tracer)` | Eslabón 2: corrección | `ANUNCIO ACTUAL` + `PROBLEMA` (feedback) + `Prompt original` (para no degradar) |

### Las tres variantes

#### A) Sin cadena — "una llamada y a rezar"

```mermaid
flowchart LR
    B["BRIEF"] --> W["writeAnnouncement"] --> R["anuncio<br/>p. ej. 312 caracteres"] --> J["auditAnnouncement → score"]
```

El requisito estaba en el prompt. El modelo no puede cumplirlo de forma fiable porque procesa tokens.

#### B) Con cadena — gate + reintentos acotados + fallback determinista

```mermaid
stateDiagram-v2
    [*] --> Borrador: writeAnnouncement
    Borrador --> Gate
    Gate --> Aprobado: lengthGate devuelve undefined
    Gate --> Corregir: feedback con el número exacto
    Corregir --> Gate: updateAnnouncement · retries++ · intento ≤ MAX_RETRIES (4)
    Corregir --> Fallback: se agotaron los 4 intentos
    Fallback --> Aprobado: si sobra, slice(0, 277) + "..."
    Aprobado --> Auditoria: auditAnnouncement
    Auditoria --> [*]
```

```ts
// Fallback determinista: el eslabón que cierra el caso no es un prompt, es el slice
if (lengthGate(announcement)) {
  if (announcement.length > MAX_CHARS) {
    announcement = `${announcement.slice(0, MAX_CHARS - 3)}...`;
  }
}
```

Las tres piezas:

| Pieza | Para qué |
|-------|----------|
| **Gate** (código) | Decide algo que el modelo no puede decidir |
| **Reintentos acotados** (`MAX_RETRIES = 4`) | Da oportunidades al modelo, con coste máximo conocido |
| **Fallback determinista** (`slice`) | Garantiza el límite superior pase lo que pase |

> ⚠️ El fallback solo garantiza el **máximo**. Si tras 4 intentos el texto se queda **corto** (< 240), no se corrige; y el `slice` podría cortar el enlace si iba al final. Son buenos puntos de discusión en clase.

#### C) Riesgo — el mismo bucle sin tope

```mermaid
flowchart TD
    W["writeAnnouncement"] --> A["pendingChecks = checks fallidos del juez"]
    A --> C{"¿pendingChecks > 0<br/>y retries menor que SAFETY_LIMIT (10)?"}
    C -->|sí| F["feedback = etiquetas de los checks fallidos"]
    F --> U["updateAnnouncement"]
    U --> H["history.push(nº de fallos) · retries++"]
    H --> A
    C -->|no| R["Trayectoria: 4 → 3 → 2 → 1 → 1 → 2 → 1 ..."]
```

Usa los 7 checks del juez como condición de salida y **no tiene fallback**. El modelo se acerca a la solución y se queda **rondando**: arregla una cosa y rompe otra. `SAFETY_LIMIT = 10` existe solo para que el laboratorio termine; en el bucle "sin tope" real, no lo habría.

> *"Cada iteración cuesta tokens. Sin tope, esto puede no terminar. Todo bucle necesita un techo Y una salida determinista."*

### Comparativa típica

| Variante | steps | tokens | score (0–7) | retries |
|----------|:----:|:------:|:-----------:|:-------:|
| Sin cadena | 1 | bajo | 4–6 | 0 |
| Con cadena | 2–5 | medio | 6–7 | 1–4 |
| Bucle sin tope | hasta 11 | **alto** | variable | hasta 10 |

> *"El gate son unas pocas líneas de TypeScript y decide algo que el modelo no puede decidir. 'Mejor a veces' y 'correcto siempre' no son lo mismo."*

---

## 7. Palabras clave del patrón

### Conceptos

| Término | Qué significa | Dónde está en el código |
|---------|---------------|-------------------------|
| **Eslabón** | Cada llamada al modelo de la cadena | `writeAnnouncement`, `updateAnnouncement` |
| **Gate (compuerta)** | Validación por **código** entre eslabones; un buen gate dice *cuánto* falla | `lengthGate(text)` |
| **Feedback exacto** | El mensaje del gate con el número de caracteres que sobran o faltan | retorno de `lengthGate` |
| **Reintentos acotados** | Número máximo de correcciones, para que el coste sea conocido | `MAX_RETRIES = 4` |
| **Fallback determinista** | Salida por código cuando se agotan los reintentos | `slice(0, MAX_CHARS - 3) + '...'` |
| **Juez programático** | Los 7 checks que dan la nota final | `auditAnnouncement(text)` |
| **Token** | Unidad con la que el modelo lee el texto; por eso no cuenta letras | Motivo del patrón |
| **Techo de seguridad** | Límite que solo existe para que el lab C termine | `SAFETY_LIMIT = 10` |

### Frases clave que guían al modelo

| Frase (literal del código) | Dónde | Qué consigue |
|----------------------------|-------|--------------|
| *"Máximo 280 caracteres, contando espacios y el enlace."* | `BRIEF` | Hace explícito qué cuenta en el límite |
| *"Usar al menos 240 caracteres."* | `BRIEF` | Evita que recorte de más |
| *"Devuelve ÚNICAMENTE el anuncio, sin comillas ni explicaciones."* | `BRIEF` | Que la salida sea medible tal cual |
| *"Devuelves solo el texto del anuncio, sin comillas, sin markdown, sin explicar lo que hiciste."* | `WRITER_INSTRUCTIONS` | Nada de texto extra que rompa la cuenta |
| *"Te sobran N. Recórtalo a 280 o menos SIN eliminar el título exacto, el precio ni el enlace."* | Feedback del gate | Corrección precisa sin perder lo obligatorio |
| *"ANUNCIO ACTUAL / PROBLEMA / Prompt original"* | `prompt` de `updateAnnouncement` | El corrector ve el texto, el fallo y los requisitos (no degrada) |

## 8. En código (AI SDK v7)

```ts
let announcement = await writeAnnouncement(tracer);           // eslabón 1

for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
  const feedback = lengthGate(announcement);                   // gate (código)
  if (!feedback) break;
  announcement = await updateAnnouncement(announcement, feedback, tracer); // eslabón 2
}

if (lengthGate(announcement) && announcement.length > MAX_CHARS) {
  announcement = `${announcement.slice(0, MAX_CHARS - 3)}...`; // fallback determinista
}
```

## 9. Cuándo usarlo

| ✅ Úsalo cuando | ❌ No hace falta cuando |
|-----------------|-------------------------|
| Existe una restricción **verificable por código** (longitud, formato, JSON, regex, tests) | La calidad es subjetiva → [Reflection](./03-reflection.md) con rúbrica |
| La tarea se divide en etapas fijas (extraer → transformar → redactar) | Los pasos dependen de lo observado → [ReAct](./04-react.md) |
| Necesitas **garantías**, no probabilidades | |

## 10. Ejercicios propuestos

1. Haz que el fallback recorte **antes** del enlace para no romperlo nunca.
2. Añade un gate que verifique título/precio/enlace además de la longitud.
3. Cambia `MAX_CHARS` a 140 y observa cuántos reintentos necesita.
4. En la variante C, guarda el **mejor** intento (menos fallos) y devuélvelo al final.
