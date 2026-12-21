import type { Request, Response } from "express";

import { getChatbotReply } from "./chatbot.service.js";

export async function handleChatbotMessage(req: Request, res: Response) {
  const message: unknown = req.body?.message;
  if (typeof message !== "string" || message.trim().length === 0) {
    return res.status(400).json({ success: false, message: "Enter a message." });
  }
  if (message.length > 500) {
    return res.status(400).json({
      success: false,
      message: "Message must be 500 characters or fewer.",
    });
  }

  try {
    const reply = await getChatbotReply(message.trim());
    return res.status(200).json({ success: true, data: { reply } });
  } catch {
    return res.status(502).json({
      success: false,
      message: "The chatbot is temporarily unavailable. Please try again.",
    });
  }
}
