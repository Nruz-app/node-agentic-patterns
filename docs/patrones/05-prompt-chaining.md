# Patrón 05 · Prompt chaining (encadenamiento de prompts)

[← 04 ReAct](./04-react.md) · [Índice](../README.md) · [Siguiente: 06 Plan-and-Execute →](./06-plan-and-execute.md)

| | |
|---|---|
| **Archivo** | `src/patterns/05-prompt-chaining/prompt-chaining.ts` |
| **Menú** | `5` → `promptChainingMain()` |
| **Variantes** | A) sin cadena · B) con cadena (gate + reintentos + fallback) · C) bucle sin tope (riesgo) |
| **Juez programático** | ✅ `auditAnnouncement(text)` — 7 verificaciones |

## 1. ¿Qué es?

Dividir una tarea en **eslabones** secuenciales, donde la salida de uno es la entrada del siguiente, e intercalar **gates** (compuertas) de **código** que validan el resultado antes de seguir.

```
Eslabón 1 (modelo) → escribe el anuncio borrador
Gate      (código) → ¿cabe en 280 caracteres?
Eslabón 2 (modelo) → recorta, sabiendo cuánto le sobra
```

> *"El modelo NO SABE contar caracteres. No es un problema de prompt: ve tokens, no letras. Y `text.length` nunca se equivoca. Esa asimetría es el patrón entero: la cadena no MEJORA el resultado, lo GARANTIZA."*

## 2. El encargo

Anuncio de lanzamiento para X (Twitter) del curso:

| Campo | Valor |
|-------|-------|
| Título | `Patrones de diseño agéntico: Respuestas efectivas a desafíos` |
| Duración | 18 horas |
| Precio | 34.99 USD |
| Enlace | `https://cursos.devtalles.com/cursos/patrones-diseno-agentico` |

Requisitos del `BRIEF`: **entre 240 y 280 caracteres** (`MIN_CHARS = MAX_CHARS - 40`), título exacto, precio, enlace, tono directo, **sin markdown, sin emojis**, sin sobrevender, solo el texto.

> Título + enlace ya suman ~120 caracteres: el margen real para el resto es pequeño.

## 3. El gate: `lengthGate(text)`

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

## 4. El juez: `auditAnnouncement(text)`

| # | Check | Verificación |
|:-:|-------|--------------|
| 1 | ≤ 280 caracteres | `text.length <= 280` |
| 2 | ≥ 240 caracteres | `text.length >= 240` |
| 3 | Título exacto | `text.includes(COURSE.title)` |
| 4 | Precio | `/34[.,]99/` |
| 5 | Enlace | `text.includes(COURSE.url)` |
| 6 | Sin markdown | `!/[#*_\`]/` |
| 7 | Sin emojis | rangos Unicode de emojis |

## 5. Los eslabones

| Función | Rol | Prompt |
|---------|-----|--------|
| `writeAnnouncement(tracer)` | Eslabón 1: borrador | `BRIEF` + `WRITER_INSTRUCTIONS` |
| `updateAnnouncement(text, feedback, tracer)` | Eslabón 2: corrección | `ANUNCIO ACTUAL` + `PROBLEMA` (feedback) + `Prompt original` (para no degradar) |

## 6. Las tres variantes

### A) Sin cadena — "una llamada y a rezar"

```mermaid
flowchart LR
    B["BRIEF"] --> W["writeAnnouncement"] --> R["anuncio<br/>p. ej. 312 caracteres"] --> J["auditAnnouncement → score"]
```

El requisito estaba en el prompt. El modelo no puede cumplirlo de forma fiable porque procesa tokens.

### B) Con cadena — gate + reintentos acotados + fallback determinista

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

### C) Riesgo — el mismo bucle sin tope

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

## 7. Comparativa típica

| Variante | steps | tokens | score (0–7) | retries |
|----------|:----:|:------:|:-----------:|:-------:|
| Sin cadena | 1 | bajo | 4–6 | 0 |
| Con cadena | 2–5 | medio | 6–7 | 1–4 |
| Bucle sin tope | hasta 11 | **alto** | variable | hasta 10 |

> *"El gate son unas pocas líneas de TypeScript y decide algo que el modelo no puede decidir. 'Mejor a veces' y 'correcto siempre' no son lo mismo."*

## 8. Cuándo usarlo

| ✅ Úsalo cuando | ❌ No hace falta cuando |
|-----------------|-------------------------|
| Existe una restricción **verificable por código** (longitud, formato, JSON, regex, tests) | La calidad es subjetiva → [Reflection](./03-reflection.md) con rúbrica |
| La tarea se divide en etapas fijas (extraer → transformar → redactar) | Los pasos dependen de lo observado → [ReAct](./04-react.md) |
| Necesitas **garantías**, no probabilidades | |

## 9. Ejercicios propuestos

1. Haz que el fallback recorte **antes** del enlace para no romperlo nunca.
2. Añade un gate que verifique título/precio/enlace además de la longitud.
3. Cambia `MAX_CHARS` a 140 y observa cuántos reintentos necesita.
4. En la variante C, guarda el **mejor** intento (menos fallos) y devuélvelo al final.
