import './helpers/string-colors.js';
import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

/**
 * Menú de patrones.
 * Para agregar un patrón nuevo, basta con añadir una entrada aquí.
 * Los imports son dinámicos: solo se carga el patrón elegido.
 */
type Option = { label: string; run: () => Promise<unknown> };

const OPTIONS: Record<string, Option> = {
  '1': {
    label: 'Tool use',
    run: async () =>
      (await import('./patterns/01-tool-use/tool-use.js')).toolUseMain(),
  },
  '2': {
    label: 'Planning',
    run: async () =>
      (await import('./patterns/02-planning/planning.js')).planningMain(),
  },
  '3': {
    label: 'Reflection',
    run: async () =>
      (await import('./patterns/03-reflection/reflection.js')).reflectionMain(),
  },
  '4a': {
    label: 'ReAct — cadena de aprobación (organigrama)',
    run: async () =>
      (await import('./patterns/04-reAct/reAct-loop.js')).reActSimpleMain(),
  },
  '4b': {
    label: 'ReAct — clima en Ottawa (API real, desambiguación)',
    run: async () =>
      (await import('./patterns/04-reAct/reAct-tarea.js')).reActWeatherMain(),
  },
  '4c': {
    label: 'ReAct — detective (descartar hipótesis)',
    run: async () =>
      (
        await import('./patterns/04-reAct/reAct-detective.js')
      ).reActDetectiveMain(),
  },
  '5': {
    label: 'Prompt chaining — anuncio de 280 caracteres (gate + reintentos)',
    run: async () =>
      (
        await import('./patterns/05-prompt-chaining/prompt-chaining.js')
      ).promptChainingMain(),
  },
  '6': {
    label: 'Plan-and-Execute — plan completo, ejecución por código',
    run: async () =>
      (
        await import('./patterns/06-plan-and-execute/plan-execute.js')
      ).planAndExecuteMain(),
  },
  '7': {
    label: 'CodeAct — el modelo escribe código en vez de JSON (node:vm)',
    run: async () =>
      (
        await import('./patterns/07-code-act/code-act.js')
      ).codeActMain(),
  },
  '8': {
    label: 'Routing — centralita: clasificar y transferir una sola vez',
    run: async () =>
      (
        await import('./patterns/08-routing/multi-routing.js')
      ).routingMain(),
  },
  '9': {
    label: 'Orchestrator-Workers — una llamada, tres departamentos',
    run: async () =>
      (
        await import('./patterns/09-orchestrator/orchestrator.js')
      ).orchestratorWorkersMain(),
  },
  '10': {
    label: 'Parallelization — plan + fan-out + integración (API RAWG)',
    run: async () =>
      (
        await import('./patterns/10-parallelization/parallelization.js')
      ).parallelizationMain(),
  },
  '11': {
    label: 'Human-in-the-loop — aprobación condicional de reembolsos (interactivo)',
    run: async () =>
      (
        await import('./patterns/11-human-loop/human-loop.js')
      ).humanInTheLoopMain(),
  },
  '0': {
    label: 'Probar conexión con el modelo',
    run: async () =>
      (
        await import('./actions/get-message-model.js')
      ).getMessageFromModelWithTrace(),
  },
  '0b': {
    label: 'Probar conexión con el modelo (LangChain · ChatAnthropic)',
    run: async () =>
      (
        await import('./actions/get-message-langchain.js')
      ).getMessageFromLangChain(),
  },
};

console.clear();

// Permite saltarse el menú pasando la opción: npm run dev -- 2
let choice = process.argv[2];

if (!choice) {
  console.log('Patrones disponibles:'.blue);
  // JS ordena primero las claves numéricas ('0', '10'…) y después las de
  // texto ('4a'…); se reordena para que el menú salga en orden natural.
  const entries = Object.entries(OPTIONS).sort(([a], [b]) =>
    a.localeCompare(b, undefined, { numeric: true })
  );
  for (const [key, { label }] of entries) {
    console.log(`  ${key.yellow}) ${label}`);
  }

  const rl = createInterface({ input, output });
  choice = (await rl.question('\n¿Qué patrón quieres ejecutar? ')).trim();
  rl.close();
}

const option = OPTIONS[choice];

if (!option) {
  console.log(`Opción no válida: "${choice}"`.red);
  process.exit(1);
}

console.log(`\n▶ Ejecutando: ${option.label}\n`.green);
await option.run();
