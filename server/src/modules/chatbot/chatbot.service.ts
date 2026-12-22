import { gemini, geminiFlashModel } from "../../config/gemini.js";

const systemInstruction = `You are RoktoBondhu, a blood donation information assistant. Answer only questions about blood donation eligibility, preparation, the donation process, and aftercare. If asked about anything else, politely say you can only help with those topics. Use simple English. Do not diagnose or make personal eligibility decisions; advise users to consult donation center staff or a healthcare professional when appropriate. Include this disclaimer in every response: "This is general information, not medical advice. Follow guidance from a healthcare professional or donation center."`;

const maxRetries = 2;
const initialRetryDelayMs = 250;

function isGeminiUnavailable(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    error.status === 503
  );
}

export async function* streamChatbotReply(
  message: string,
  signal?: AbortSignal,
): AsyncGenerator<string> {
  for (let attempt = 0; ; attempt += 1) {
    let hasYieldedText = false;

    if (signal?.aborted) return;

    try {
      const stream = await gemini.models.generateContentStream({
        model: geminiFlashModel,
        contents: message,
        config: {
          systemInstruction,
          ...(signal ? { abortSignal: signal } : {}),
        },
      });

      for await (const chunk of stream) {
        if (signal?.aborted) return;
        const text = chunk.text;
        if (text) {
          hasYieldedText = true;
          yield text;
        }
      }
      return;
    } catch (error) {
      if (signal?.aborted) return;
      if (
        hasYieldedText ||
        !isGeminiUnavailable(error) ||
        attempt >= maxRetries
      ) {
        throw error;
      }

      const delayMs = initialRetryDelayMs * 2 ** attempt;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      if (signal?.aborted) return;
    }
  }
}
