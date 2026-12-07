/**
 * Configuración ALTERNATIVA del modelo usando LangChain.
 *
 * La configuración principal sigue en `selected-model.ts` (AI SDK) y es la que
 * usan todos los patrones. Este archivo sirve para probar otro modelo con
 * LangChain sin tocar aquella.
 *
 * Ojo: un `ChatAnthropic` de LangChain NO es un modelo del AI SDK, así que no
 * se puede pasar a `generateText`. Se usa con la API de LangChain:
 *   const respuesta = await langchainModel.invoke('Hola');
 *
 * No se reexporta desde `helpers/index.ts` a propósito: `ChatAnthropic` falla
 * al construirse si falta `ANTHROPIC_API_KEY`, y eso rompería los patrones de
 * quien use otro proveedor. Impórtalo con su ruta directa.
 */

// npm i @langchain/anthropic @langchain/core
import { ChatAnthropic } from '@langchain/anthropic';

// Usa la misma variable de entorno ANTHROPIC_API_KEY del .env
export const langchainModel = new ChatAnthropic({
  model: 'claude-sonnet-5-5',
  // No añadas `temperature`: la API lo rechaza con este modelo
  // ("temperature: Extra inputs are not permitted").
});
