# 00 · Visión general del proyecto

[← Índice](./README.md) · [Siguiente: Arquitectura →](./01-arquitectura.md)

## ¿Qué es este proyecto?

Un **laboratorio práctico** para aprender *patrones de diseño agénticos*: formas reutilizables de organizar las llamadas a un modelo de lenguaje (LLM), las herramientas que puede usar y el código que lo rodea, para que un agente resuelva tareas que una sola llamada al modelo resolvería mal.

Está construido con:

| Tecnología | Papel |
|------------|-------|
| **TypeScript** (modo `strict`, ESM) | Lenguaje de todo el proyecto |
| **Node.js** + `tsx` | Ejecución directa de `.ts` sin compilar |
| **[AI SDK](https://ai-sdk.dev) v7** (`ai`) | `generateText`, `tool`, `Output.object`, `stopWhen`… |
| **Proveedores `@ai-sdk/*`** | Anthropic, Groq, OpenAI, Google, Ollama (intercambiables) |
| **Zod** | Esquemas de entrada de herramientas y de salida estructurada |

## Objetivo

1. **Ver con tus propios ojos** el problema que resuelve cada patrón: cada laboratorio ejecuta primero la tarea **sin** el patrón y después **con** el patrón.
2. **Medir el coste**: cada variante reporta cuántos pasos (`steps`) y tokens (`totalTokens`) consumió. Ningún patrón es gratis.
3. **Medir la calidad con un juez objetivo**: cuando el resultado se puede verificar, un *juez programático* (código determinista, no el modelo) da la nota (`score`).
4. **Aprender cuándo NO usar un patrón**: cada laboratorio termina con una conclusión sobre qué compra el patrón y qué cuesta.

## La idea didáctica común

Todos los laboratorios siguen la misma forma:

```mermaid
flowchart LR
    D["Datos en memoria<br/>que el modelo NO conoce"] --> A["Variante A<br/>SIN patrón"]
    D --> B["Variante B (y C)<br/>CON patrón"]
    A --> T1["createTracer<br/>steps · tokens"]
    B --> T2["createTracer<br/>steps · tokens"]
    A --> J["Juez programático<br/>score"]
    B --> J
    T1 --> C["console.table<br/>COMPARATIVA"]
    T2 --> C
    J --> C
    C --> K["Conclusión:<br/>qué compra y qué cuesta"]
```

- **Datos que el modelo no puede conocer** (un catálogo de cursos inventado, un organigrama, expedientes policiales…). Así, si el modelo responde bien, es porque usó el patrón, no porque lo memorizó.
- **Restricciones cruzadas** (horas, prioridades, límites de caracteres…) que una sola llamada suele romper.
- **Variante sin patrón vs. con patrón**, cada una con su propio *tracer*.
- **Juez programático**: verificación con `includes` / expresiones regulares / `text.length`. El modelo puede afirmar que lo hizo bien; el juez dice la verdad.

## Mapa de patrones

```mermaid
mindmap
  root((Patrones<br/>agénticos))
    01 Tool use
      Consultar datos reales
      findCourses
    02 Planning
      Plan antes de ejecutar
      Restricciones cruzadas
    03 Reflection
      Autocrítica
      Rúbrica explícita
      Juez programático
    04 ReAct
      Pensar actuar observar
      4a Organigrama
      4b Clima Ottawa
      4c Detective
    05 Prompt chaining
      Eslabones + gate
      Reintentos acotados
      Fallback determinista
    06 Plan and Execute
      Plan de herramientas
      Ejecución sin modelo
```

## ¿Qué problema resuelve cada patrón?

| Opción menú | Patrón | Problema que demuestra | Qué compra | Qué cuesta |
|:-:|--------|------------------------|------------|------------|
| `1` | [Tool use](./patrones/01-tool-use.md) | El modelo inventa precios de cursos que no conoce | Datos reales | 1–2 pasos más |
| `2` | [Planning](./patrones/02-planning.md) | Al resolver todo de golpe se pierden restricciones | Que las restricciones sobrevivan | Muchas más llamadas y tokens |
| `3` | [Reflection](./patrones/03-reflection.md) | El modelo se aprueba a sí mismo | Mejora real **si hay rúbrica** | Iteraciones de crítica + reescritura |
| `4a` | [ReAct · organigrama](./patrones/04-react.md#4a--cadena-de-aprobación-organigrama) | La longitud de la cadena solo se conoce recorriéndola | Adaptarse a lo observado | Una llamada por paso |
| `4b` | [ReAct · clima Ottawa](./patrones/04-react.md#4b--clima-en-ottawa-api-real-desambiguación) | Una herramienta devuelve un resultado válido pero **equivocado** | Detectar la discrepancia y corregir | Más pasos |
| `4c` | [ReAct · detective](./patrones/04-react.md#4c--detective-descartar-hipótesis) | La hipótesis "obvia" es falsa | Cambiar de hipótesis a mitad de camino | Más pasos y tokens |
| `5` | [Prompt chaining](./patrones/05-prompt-chaining.md) | El modelo no sabe contar caracteres | **Garantía**, no "mejor a veces" | Reintentos |
| `6` | [Plan-and-Execute](./patrones/06-plan-and-execute.md) | ReAct es caro cuando el camino es predecible | Menos llamadas y tokens | Ceguera a resultados intermedios |
| `0` | Verificar conexión | ¿Está bien la API key / el modelo? | — | 1 llamada |

## Progresión del curso

Los patrones están ordenados para que cada uno resuelva una limitación del anterior:

```mermaid
flowchart TD
    P1["01 Tool use<br/>el modelo puede CONSULTAR"] -->|"¿y si hay muchas restricciones?"| P2["02 Planning<br/>descompone antes de actuar"]
    P2 -->|"¿y si el resultado tiene fallos?"| P3["03 Reflection<br/>se critica con rúbrica"]
    P3 -->|"¿y si el camino no se conoce de antemano?"| P4["04 ReAct<br/>decide tras observar"]
    P4 -->|"¿y si hay algo que el modelo NO puede verificar?"| P5["05 Prompt chaining<br/>el código hace de gate"]
    P5 -->|"¿y si ReAct es demasiado caro?"| P6["06 Plan-and-Execute<br/>plan de una vez, ejecuta el código"]
    P6 -.->|"si un paso depende de otro"| P4
```

## Advertencia importante

> ⚠️ **Ejecutar un patrón hace llamadas reales (y de pago) al modelo.** Revisa qué proveedor está activo en `src/helpers/selected-model.ts` antes de ejecutar. Los laboratorios con bucles (Reflection, Prompt chaining, ReAct) pueden hacer más de 10 llamadas por ejecución.
