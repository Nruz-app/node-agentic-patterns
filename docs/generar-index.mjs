/**
 * Genera docs/index.html a partir de los .md de esta carpeta.
 *
 * Uso (desde la raíz del proyecto):
 *   node docs/generar-index.mjs
 *
 * El HTML resultante es autocontenido: los documentos van embebidos como
 * JSON (así funciona abriéndolo con doble clic, sin servidor). En el
 * navegador se renderizan con `marked` y los diagramas con `mermaid`,
 * ambos cargados desde CDN.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DOCS_DIR = dirname(fileURLToPath(import.meta.url));

/** Orden y agrupación de la barra lateral. `id` = ruta relativa sin .md */
const SECTIONS = [
  {
    group: 'Fundamentos',
    items: [
      { id: '00-vision-general', title: 'Visión general', icon: '🎯' },
      { id: '01-arquitectura', title: 'Arquitectura', icon: '🏗️' },
      { id: '02-helpers-y-utilidades', title: 'Helpers y utilidades', icon: '🧰' },
      { id: '03-guia-de-uso', title: 'Guía de uso', icon: '🚀' },
    ],
  },
  {
    group: 'Patrones',
    items: [
      { id: 'patrones/01-tool-use', title: '01 · Tool use', icon: '🔧', key: '1' },
      { id: 'patrones/02-planning', title: '02 · Planning', icon: '🗺️', key: '2' },
      { id: 'patrones/03-reflection', title: '03 · Reflection', icon: '🪞', key: '3' },
      { id: 'patrones/04-react', title: '04 · ReAct', icon: '🔁', key: '4a·4b·4c' },
      { id: 'patrones/05-prompt-chaining', title: '05 · Prompt chaining', icon: '⛓️', key: '5' },
      { id: 'patrones/06-plan-and-execute', title: '06 · Plan-and-Execute', icon: '📋', key: '6' },
      { id: 'patrones/07-code-act', title: '07 · CodeAct', icon: '💻', key: '7' },
      { id: 'patrones/08-routing', title: '08 · Routing', icon: '🔀', key: '8' },
      { id: 'patrones/09-orchestrator-workers', title: '09 · Orchestrator-Workers', icon: '🎼', key: '9' },
      { id: 'patrones/10-parallelization', title: '10 · Parallelization', icon: '⚡', key: '10' },
      { id: 'patrones/11-human-in-the-loop', title: '11 · Human-in-the-loop', icon: '🙋', key: '11' },
    ],
  },
  {
    group: 'Referencia',
    items: [
      { id: '07-comparativa-de-patrones', title: 'Comparativa', icon: '⚖️' },
      { id: '08-glosario', title: 'Glosario', icon: '📖' },
      { id: 'README', title: 'Índice de documentos', icon: '🗂️' },
    ],
  },
];

const docs = {};
for (const { items } of SECTIONS) {
  for (const item of items) {
    docs[item.id] = readFileSync(join(DOCS_DIR, `${item.id}.md`), 'utf8');
  }
}

// JSON seguro para incrustar dentro de <script>
const json = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

const template = readFileSync(join(DOCS_DIR, 'index.template.html'), 'utf8');
// Se usa una función como reemplazo para que los `$` del contenido
// (p. ej. `${text.length}`) no se interpreten como patrones de replace.
const html = template
  .replace('/*__SECTIONS__*/[]', () => json(SECTIONS))
  .replace('/*__DOCS__*/{}', () => json(docs));

writeFileSync(join(DOCS_DIR, 'index.html'), html);
console.log(`docs/index.html generado (${Object.keys(docs).length} documentos).`);
