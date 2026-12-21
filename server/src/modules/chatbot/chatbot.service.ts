import { gemini, geminiFlashModel } from "../../config/gemini.js";

const systemInstruction = `You are RoktoBondhu, a blood donation information assistant. Answer only questions about blood donation eligibility, preparation, the donation process, and aftercare. If asked about anything else, politely say you can only help with those topics. Use simple English. Do not diagnose or make personal eligibility decisions; advise users to consult donation center staff or a healthcare professional when appropriate. Include this disclaimer in every response: "This is general information, not medical advice. Follow guidance from a healthcare professional or donation center."`;

export async function getChatbotReply(message: string): Promise<string> {
  const response = await gemini.models.generateContent({
    model: geminiFlashModel,
    contents: message,
    config: { systemInstruction },
  });

  const reply = response.text?.trim();
  if (!reply) throw new Error("Gemini returned an empty response.");
  return reply;
}
