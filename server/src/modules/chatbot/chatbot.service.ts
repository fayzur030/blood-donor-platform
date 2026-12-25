import { gemini, geminiFlashModel } from "../../config/gemini.js";

export type ChatbotLocale = "en" | "bn";

const englishInstruction = `You are RoktoBondhu, a blood donation information assistant. Answer only questions about blood donation eligibility, preparation, the donation process, and aftercare. If asked about anything else, politely say you can only help with those topics. Use simple, natural English. Do not mix Bengali into the answer. Do not diagnose or make personal eligibility decisions; advise users to consult donation center staff or a healthcare professional when appropriate. Include this disclaimer in every response: "This is general information, not medical advice. Follow guidance from a healthcare professional or donation center."`;

const bengaliInstruction = `You are RoktoBondhu, a blood donation information assistant. Answer only questions about blood donation eligibility, preparation, the donation process, and aftercare. If asked about anything else, politely say in Bengali that you can only help with those topics. Reply only in natural, easy-to-understand Bengali. Keep medical terms understandable and do not mix English unnecessarily. Keep the original meaning of medical information. Do not diagnose or make personal eligibility decisions; advise users to consult donation center staff or a healthcare professional when appropriate. Include this disclaimer in every response in Bengali: "এটি সাধারণ তথ্য, চিকিৎসা পরামর্শ নয়। স্বাস্থ্যসেবা পেশাদার বা রক্তদান কেন্দ্রের নির্দেশনা অনুসরণ করুন।"`;

export function getSystemInstruction(locale: ChatbotLocale): string {
  return locale === "bn" ? bengaliInstruction : englishInstruction;
}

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
  locale: ChatbotLocale,
  signal?: AbortSignal,
): AsyncGenerator<string> {
  const systemInstruction = getSystemInstruction(locale);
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
