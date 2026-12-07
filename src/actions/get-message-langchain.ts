/**
 * Verificación de conexión usando la configuración alternativa de LangChain
 * (`helpers/selected-model-langchain.ts`).
 */

import '../helpers/string-colors.js';

export async function getMessageFromLangChain() {
  try {
    // Import dinámico: si falta la API key el error cae en el catch.
    const { langchainModel } = await import(
      '../helpers/selected-model-langchain.js'
    );

    const response = await langchainModel.invoke(
      'Responde solamente con: "OK, todo listo!"',
    );

    console.log(`Respuesta del modelo (LangChain):`, response.text.green);

    const usage = response.usage_metadata;
    const summary = {
      modelo: langchainModel.model,
      inputTokens: usage?.input_tokens ?? '?',
      outputTokens: usage?.output_tokens ?? '?',
      totalTokens: usage?.total_tokens ?? '?',
    };
    console.table(summary);
    return summary;
  } catch (error) {
    console.log(`\n  ❌ La llamada al modelo con LangChain falló.\n`.red);
    console.log(
      '  → ¿Está definida ANTHROPIC_API_KEY en tu .env?'.yellow,
    );
    console.log(
      '  → Revisa el modelo en helpers/selected-model-langchain.ts',
    );
    console.error(error);
  }
}
