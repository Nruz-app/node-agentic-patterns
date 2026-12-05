# Documentación — Patrones de Diseño Agéntico

Esta carpeta documenta **todo el proyecto**: para qué sirve, cómo está construido, cómo se conectan sus piezas y, sobre todo, cómo funciona cada patrón agéntico paso a paso, con diagramas UML (Mermaid) y el caso de ejemplo de cada laboratorio explicado en detalle.

> 💡 **Versión visual:** abre [`index.html`](./index.html) en el navegador (doble clic). Contiene lo mismo que estos documentos, con navegación lateral, buscador, modo oscuro y los diagramas renderizados.

## Orden de lectura recomendado

| # | Documento | Qué aprendes |
|---|-----------|--------------|
| 0 | [Visión general](./00-vision-general.md) | Objetivo del proyecto, idea didáctica, mapa de patrones |
| 1 | [Arquitectura](./01-arquitectura.md) | Cómo se conectan `main.ts`, los patrones, los helpers y el proveedor del modelo |
| 2 | [Helpers y utilidades](./02-helpers-y-utilidades.md) | `model`, `createTracer`, `string-colors`, verificación de conexión |
| 3 | [Guía de uso](./03-guia-de-uso.md) | Instalar, configurar `.env`, cambiar de proveedor, ejecutar, crear un patrón nuevo |
| 4 | [01 · Tool use](./patrones/01-tool-use.md) | El modelo consulta datos reales en vez de inventarlos |
| 5 | [02 · Planning](./patrones/02-planning.md) | Descomponer antes de ejecutar para no perder restricciones |
| 6 | [03 · Reflection](./patrones/03-reflection.md) | Autocrítica con rúbrica (y por qué la ingenua no sirve) |
| 7 | [04 · ReAct](./patrones/04-react.md) | Bucle pensar → actuar → observar (3 laboratorios) |
| 8 | [05 · Prompt chaining](./patrones/05-prompt-chaining.md) | Eslabones de modelo + *gates* de código |
| 9 | [06 · Plan-and-Execute](./patrones/06-plan-and-execute.md) | Plan completo en una llamada, ejecución por código |
| 10 | [07 · CodeAct](./patrones/07-code-act.md) | La acción es un programa que se ejecuta en un sandbox |
| 11 | [08 · Routing](./patrones/08-routing.md) | Clasificar una vez y transferir al especialista |
| 12 | [09 · Orchestrator-Workers](./patrones/09-orchestrator-workers.md) | Un orquestador delega en varios workers e integra |
| 13 | [10 · Parallelization](./patrones/10-parallelization.md) | Planificar, ejecutar en paralelo e integrar |
| 14 | [11 · Human-in-the-loop](./patrones/11-human-in-the-loop.md) | Una persona aprueba lo que se sale de la política |
| 15 | [Comparativa de patrones](./07-comparativa-de-patrones.md) | Cuándo usar cada uno: tabla y árbol de decisión |
| 16 | [Glosario](./08-glosario.md) | Términos clave del curso |

## Estructura de esta carpeta

```
docs/
├── index.html                     ← portal visual (GENERADO: no editar a mano)
├── index.template.html            ← plantilla del portal (estilos, navegación, buscador)
├── generar-index.mjs              ← script que embebe los .md en index.html
├── README.md                      ← este índice
├── 00-vision-general.md
├── 01-arquitectura.md
├── 02-helpers-y-utilidades.md
├── 03-guia-de-uso.md
├── 07-comparativa-de-patrones.md
├── 08-glosario.md
└── patrones/
    ├── 01-tool-use.md
    ├── 02-planning.md
    ├── 03-reflection.md
    ├── 04-react.md
    ├── 05-prompt-chaining.md
    ├── 06-plan-and-execute.md
    ├── 07-code-act.md
    ├── 08-routing.md
    ├── 09-orchestrator-workers.md
    ├── 10-parallelization.md
    └── 11-human-in-the-loop.md
```

## Estructura de cada página de patrón

Todas las páginas de `patrones/` siguen la misma plantilla: **1.** ¿Qué es? · **2.** Analogía · **3.** ¿Qué problema resuelve? · **4.** Diagrama sencillo · **5.** Caso práctico del laboratorio · **6.** Los casos (sin vs con patrón) · *En detalle* · **7.** Palabras clave del patrón · **8.** En código · **9.** Cuándo usarlo · **10.** Ejercicios. Ver [Visión general](./00-vision-general.md#cómo-leer-la-página-de-cada-patrón).

## Mantener `index.html` actualizado

Los `.md` son la **fuente de verdad**. `index.html` se genera a partir de ellos (los embebe como JSON, por eso funciona con doble clic y sin servidor). Después de editar cualquier `.md`, regenera el portal desde la raíz del proyecto:

```bash
node docs/generar-index.mjs
```

Si añades un documento nuevo, agrégalo también a la lista `SECTIONS` de `generar-index.mjs`.

**Publicación online:** el workflow `.github/workflows/docs.yml` ejecuta este mismo script en GitHub Actions y publica el resultado en **GitHub Pages** en cada push a `main` que toque `docs/` (ver la sección *Publicar la documentación (GitHub Pages)* del `README.md` de la raíz del proyecto).

## Sobre los diagramas

Todos los diagramas están escritos en **Mermaid** (sintaxis UML en texto):

- En **GitHub** y en **VS Code** (con la extensión *Markdown Preview Mermaid Support*) se ven renderizados directamente en los `.md`.
- En [`index.html`](./index.html) se renderizan con la librería Mermaid cargada desde CDN (requiere conexión a internet la primera vez).

Tipos de diagrama usados:

| Tipo UML | Para qué se usa aquí |
|----------|----------------------|
| Componentes (`flowchart`) | Cómo se conectan los módulos del proyecto |
| Clases (`classDiagram`) | Tipos de datos de cada escenario y del tracer |
| Secuencia (`sequenceDiagram`) | Quién llama a quién: usuario → código → modelo → herramienta |
| Actividad (`flowchart`) | El flujo de cada variante (sin patrón / con patrón) |
| Estados (`stateDiagram-v2`) | Los bucles: reflexión, gates, ciclo ReAct |
