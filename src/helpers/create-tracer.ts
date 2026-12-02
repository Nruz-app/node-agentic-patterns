/**
 * Esta función ayuda a poder ver el progreso de la ejecución del modelo
 * NO ES NECESARIA, pero
 * si queremos comprender el razonamiento y pasos del modelo, nos ayudará
 *
 * Uso: generateText({ ..., onStepEnd: tracer.onStepEnd })
 * (en AI SDK v7 `onStepFinish` está obsoleto; se usa `onStepEnd`)
 */

import type { GenerateTextStepEndEvent, ToolSet } from 'ai';

// Máximo de caracteres a mostrar por línea de traza.
// Se puede configurar con la variable de entorno AI_MAX_CHARS (por defecto 150).
const DEFAULT_MAX_CHARS = 150;
const parsedMaxChars = Number.parseInt(process.env.AI_MAX_CHARS ?? '', 10);
export const AI_MAX_CHARS =
  Number.isInteger(parsedMaxChars) && parsedMaxChars > 0
    ? parsedMaxChars
    : DEFAULT_MAX_CHARS;

// Convierte cualquier valor a texto y lo recorta para no saturar la consola
function preview(value: unknown, max = AI_MAX_CHARS): string {
  const text =
    typeof value === 'string' ? value : (JSON.stringify(value) ?? String(value));
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

export function createTracer(label: string) {
  let steps = 0;
  let totalTokens = 0;

  return {
    onStepEnd<TOOLS extends ToolSet>({
      stepNumber,
      toolCalls,
      toolResults,
      text,
      usage,
    }: GenerateTextStepEndEvent<TOOLS>) {
      try {
        steps++;
        const tokens = usage?.totalTokens ?? 0;
        totalTokens += tokens;

        console.log(
          `\n  ┌─ [${label.blue}] ${`step ${stepNumber + 1}`.yellow} · ${`${tokens} tokens`.purple}`,
        );

        for (const call of toolCalls) {
          console.log(
            `  │  ${'TOOL'.yellow}  → ${call.toolName.blue}(${preview(call.input)})`,
          );
        }

        for (const result of toolResults) {
          console.log(`  │  ${'RESULT'.green}← ${preview(result.output)}`);
        }

        if (text.trim()) {
          console.log(`  │  ${'TEXT'.purple}  → ${preview(text.trim())}`);
        }

        console.log(`  └─`);
      } catch (error) {
        console.error(`Error al trazar el paso ${steps}:`, error);
      }
    },

    // Retorna un objeto con el número de pasos y el total de tokens utilizados
    // { steps: 4, totalTokens: 100 }
    summary: () => ({ steps, totalTokens }),
  };
}
