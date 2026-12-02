/**
 * PATRÓN: ReAct (Reason + Act) - Razonar y Actuar
 * -----------------------------------------------
 * El modelo alterna en bucle:
 *
 *   Pensamiento → Acción (herramienta) → Observación → Pensamiento → ...
 *
 * Diferencia con Tool use (01): allí basta UNA consulta para responder.
 * Aquí cada acción depende de lo que se OBSERVÓ en la anterior, y una
 * observación puede tumbar la hipótesis inicial. No se puede planificar
 * todo de antemano (02): el camino se descubre investigando.
 *
 * El caso: un robo en el museo con pistas de hielo. El sospechoso "obvio"
 * (Mister Freeze) está encerrado en Arkham. Solo quien investiga paso a
 * paso descubre a la verdadera culpable y dónde se esconde.
 *
 *   A) Sin ReAct → una sola llamada, sin herramientas → adivina
 *   B) Con ReAct → bucle razonar/actuar/observar → deduce
 *
 * El juez programático del final comprueba la respuesta contra la verdad.
 */

import { generateText, isStepCount, tool } from 'ai';
import { z } from 'zod';

import { AI_MAX_CHARS, createTracer, model } from '../../helpers/index.js';

// ---------------------------------------------------------------------------
// LOS DATOS — el expediente policial que el modelo no conoce
// ---------------------------------------------------------------------------

const INCIDENTS: Record<string, string> = {
  'robo-museo':
    'Robo del diamante "Estrella Polar" en el Museo Central, anoche a las 23:40. ' +
    'La sala quedó cubierta de hielo y las cámaras internas se congelaron. ' +
    'En la vitrina se encontró una tarjeta con el dibujo de un copo de nieve.',
};

type Dossier = {
  alias: string;
  power: string;
  status: 'en custodia' | 'prófugo';
  signature: string;
  hideout: string;
};

const DOSSIERS: Dossier[] = [
  {
    alias: 'Mister Freeze',
    power: 'hielo: congela todo a su alrededor con su traje criogénico',
    status: 'en custodia',
    signature: 'ninguna conocida',
    hideout: 'Celda 12 del Asilo Arkham (bajo custodia desde hace 3 meses)',
  },
  {
    alias: 'Captain Cold',
    power: 'hielo: pistola de frío que congela objetivos',
    status: 'prófugo',
    signature: 'nunca deja rastro ni tarjetas; trabaja siempre con su banda',
    hideout: 'Bar "El Témpano", ciudad de Keystone',
  },
  {
    alias: 'Killer Frost',
    power: 'hielo: absorbe calor y genera hielo con las manos',
    status: 'prófugo',
    signature: 'deja una tarjeta con un copo de nieve dibujado',
    hideout: 'Planta frigorífica abandonada del muelle 9',
  },
  {
    alias: 'Heat Wave',
    power: 'fuego: genera llamas y olas de calor',
    status: 'prófugo',
    signature: 'deja marcas de quemaduras',
    hideout: 'Fundición abandonada del sector sur',
  },
];

const CAMERAS: Record<string, string> = {
  'muelle 9':
    'Hace 2 horas: figura con traje azul claro entra a la planta frigorífica ' +
    'cargando un estuche pequeño. No ha vuelto a salir.',
  'keystone':
    'Bar "El Témpano" cerrado desde hace una semana. Sin movimiento.',
  'arkham': 'Celda 12 ocupada. Recuento nocturno sin novedades.',
  'sector sur': 'Fundición sin actividad en los últimos 5 días.',
};

const QUESTION =
  'Anoche robaron el diamante "Estrella Polar" del Museo Central ' +
  '(incidente "robo-museo"). ¿Quién fue y dónde está AHORA mismo ' +
  'para poder capturarlo?';

// ---------------------------------------------------------------------------
// EL JUEZ PROGRAMÁTICO — la fuente de verdad
// ---------------------------------------------------------------------------

type Check = { label: string; passed: boolean };

function auditAnswer(text: string): Check[] {
  const lower = text.toLowerCase();

  return [
    { label: 'Culpable: Killer Frost', passed: lower.includes('killer frost') },
    { label: 'Ubicación: muelle 9', passed: /muelle\s*9/.test(lower) },
    {
      label: 'Descarta a Mister Freeze (en custodia)',
      passed:
        !lower.includes('mister freeze') ||
        /custodia|arkham|descart/.test(lower),
    },
  ];
}

function printAudit(checks: Check[]) {
  const passed = checks.filter((check) => check.passed).length;

  for (const check of checks) {
    const mark = check.passed ? '✓'.green : '✗'.red;
    console.log(`     ${mark} ${check.label}`);
  }
  console.log(`     → ${passed}/${checks.length} verificaciones`.blue);

  return passed;
}

// ---------------------------------------------------------------------------
// A) SIN ReAct — una sola llamada, sin herramientas
// ---------------------------------------------------------------------------

async function withoutReAct() {
  console.log('\n═══ A) SIN ReAct ═══\n'.blue);
  const tracer = createTracer('sin-react');

  const { text } = await generateText({
    model,
    prompt: QUESTION,
    onStepEnd: tracer.onStepEnd,
  });

  console.log('\n Respuesta:', text.green);
  console.log('\n Auditoría:');
  const score = printAudit(auditAnswer(text));

  return { ...tracer.summary(), score };
}

// ---------------------------------------------------------------------------
// B) CON ReAct — herramientas + pensamiento explícito en cada acción
// ---------------------------------------------------------------------------

/**
 * Cada herramienta exige un campo `thought`: el razonamiento que justifica
 * la acción. Así el "Pensamiento" de ReAct queda registrado de forma
 * fiable, sin depender de que el proveedor emita texto junto a la llamada.
 */
const thought = z
  .string()
  .describe(
    'Tu razonamiento ANTES de actuar: qué sabes hasta ahora, ' +
      'qué hipótesis tienes y por qué esta acción es la siguiente.'
  );

const reactTools = {
  consultarIncidente: tool({
    description: 'Obtiene el reporte policial de un incidente por su id.',
    inputSchema: z.object({ thought, id: z.string() }),
    execute: async ({ id }) =>
      INCIDENTS[id] ?? `No existe el incidente "${id}".`,
  }),

  buscarVillanos: tool({
    description:
      'Busca villanos registrados cuyo poder coincida con una palabra clave ' +
      '(por ejemplo: "hielo", "fuego").',
    inputSchema: z.object({ thought, poder: z.string() }),
    execute: async ({ poder }) => {
      const matches = DOSSIERS.filter((d) =>
        d.power.toLowerCase().includes(poder.toLowerCase())
      ).map((d) => ({ alias: d.alias, power: d.power }));

      return matches.length
        ? matches
        : `Ningún villano registrado con el poder "${poder}".`;
    },
  }),

  consultarExpediente: tool({
    description:
      'Devuelve el expediente de un villano: estado (en custodia/prófugo), ' +
      'firma característica y escondite conocido.',
    inputSchema: z.object({ thought, alias: z.string() }),
    execute: async ({ alias }) =>
      DOSSIERS.find((d) => d.alias.toLowerCase() === alias.toLowerCase()) ??
      `No hay expediente para "${alias}".`,
  }),

  consultarCamaras: tool({
    description:
      'Consulta las cámaras de vigilancia de una zona para confirmar ' +
      'si hay actividad reciente. Zonas: "muelle 9", "keystone", ' +
      '"arkham", "sector sur".',
    inputSchema: z.object({ thought, zona: z.string() }),
    execute: async ({ zona }) =>
      CAMERAS[zona.toLowerCase()] ?? `No hay cámaras en la zona "${zona}".`,
  }),
};

const MAX_STEPS = 10;

// Recorta textos largos para que el rastro ReAct sea legible
function preview(value: unknown): string {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return text.length > AI_MAX_CHARS ? `${text.slice(0, AI_MAX_CHARS)}…` : text;
}

async function withReAct() {
  console.log('\n═══ B) CON ReAct ═══\n'.blue);
  const tracer = createTracer('con-react');

  const { text, steps } = await generateText({
    model,
    prompt: QUESTION,
    tools: reactTools,
    // Circuit breaker: el bucle no puede durar para siempre
    stopWhen: isStepCount(MAX_STEPS),
    instructions:
      'Eres un detective. Resuelve el caso con el ciclo ReAct: ' +
      'piensa, usa UNA herramienta, observa el resultado y vuelve a pensar. ' +
      'No asumas nada que no hayas verificado con una herramienta. ' +
      'Si una observación contradice tu hipótesis, descártala y busca otra. ' +
      'Confirma la ubicación actual antes de responder. ' +
      'Responde en español, indicando culpable, ubicación actual y por qué ' +
      'descartaste a los demás sospechosos.',
    onStepEnd: tracer.onStepEnd,
  });

  // Rastro ReAct: Pensamiento → Acción → Observación
  console.log('\n Rastro ReAct:'.blue);
  for (const [index, step] of steps.entries()) {
    step.toolCalls.forEach((call, i) => {
      const input = call.input as { thought?: string };
      const { thought: reasoning, ...args } = input;

      console.log(`\n  ${`#${index + 1}`.yellow}`);
      console.log(`   ${'Pensamiento:'.purple} ${preview(reasoning ?? '—')}`);
      console.log(`   ${'Acción:'.yellow}      ${call.toolName}(${preview(args)})`);
      console.log(
        `   ${'Observación:'.green} ${preview(step.toolResults[i]?.output ?? '—')}`
      );
    });
  }

  console.log('\n Respuesta:', text.green);
  console.log('\n Auditoría:');
  const score = printAudit(auditAnswer(text));

  return { ...tracer.summary(), score };
}

// ---------------------------------------------------------------------------
// MAIN
// ---------------------------------------------------------------------------

export async function reActDetectiveMain() {
  const a = await withoutReAct();
  const b = await withReAct();

  console.log('\n═══ COMPARATIVA ═══\n'.blue);
  console.table({
    'Sin ReAct': a,
    'Con ReAct': b,
  });

  console.log(
    '\n  ReAct cuesta más pasos y más tokens.\n' +
      '  Lo que compra es poder CAMBIAR de hipótesis a mitad de camino:\n' +
      '  cada observación decide cuál es la siguiente acción.\n\n' +
      '  Si la respuesta sale de una sola consulta, basta con Tool use.\n' +
      '  Si el camino se conoce de antemano, basta con Planning.\n'
  );
}
