import type { Request, Response } from "express";

import { streamChatbotReply } from "./chatbot.service.js";

const unavailableMessage =
  "The chatbot is temporarily unavailable. Please try again.";

function writeChatbotEvent(res: Response, event: Record<string, string>) {
  res.write(`data: ${JSON.stringify(event)}\n\n`);
}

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

  const replyStream = streamChatbotReply(message.trim());
  let firstChunk: IteratorResult<string>;

  try {
    firstChunk = await replyStream.next();
  } catch {
    return res.status(502).json({
      success: false,
      message: unavailableMessage,
    });
  }

  if (firstChunk.done) {
    return res.status(502).json({
      success: false,
      message: unavailableMessage,
    });
  }

  res.status(200);
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();
  writeChatbotEvent(res, { type: "chunk", text: firstChunk.value });

  try {
    for await (const text of replyStream) {
      writeChatbotEvent(res, { type: "chunk", text });
    }
    writeChatbotEvent(res, { type: "done" });
  } catch {
    writeChatbotEvent(res, { type: "error", message: unavailableMessage });
  } finally {
    res.end();
  }
}
