import type { Request, Response } from "express";

import { streamChatbotReply, type ChatbotLocale } from "./chatbot.service.js";

const unavailableMessage =
  "The chatbot is temporarily unavailable. Please try again.";
const busyMessage = "The chatbot is busy. Please try again shortly.";
const firstChunkTimeoutMs = 15_000;
const totalStreamTimeoutMs = 60_000;
const maxConcurrentStreams = 5;

let activeStreams = 0;

function writeChatbotEvent(res: Response, event: Record<string, string>) {
  if (res.writableEnded || res.destroyed) return;
  res.write(`data: ${JSON.stringify(event)}\n\n`);
}

export async function handleChatbotMessage(req: Request, res: Response) {
  const message: unknown = req.body?.message;
  const locale: ChatbotLocale = req.body?.locale === "bn" ? "bn" : "en";
  if (typeof message !== "string" || message.trim().length === 0) {
    return res.status(400).json({ success: false, message: "Enter a message." });
  }
  if (message.length > 500) {
    return res.status(400).json({
      success: false,
      message: "Message must be 500 characters or fewer.",
    });
  }

  if (activeStreams >= maxConcurrentStreams) {
    res.setHeader("Retry-After", "5");
    return res.status(429).json({ success: false, message: busyMessage });
  }

  activeStreams += 1;
  const abortController = new AbortController();
  let clientDisconnected = false;
  let firstChunkTimer: NodeJS.Timeout | undefined;
  let totalTimer: NodeJS.Timeout | undefined;

  const abortStream = () => {
    if (!abortController.signal.aborted) abortController.abort();
  };

  const handleClientClose = () => {
    if (!res.writableEnded) {
      clientDisconnected = true;
      abortStream();
    }
  };

  res.on("close", handleClientClose);

  try {
    const replyStream = streamChatbotReply(
      message.trim(),
      locale,
      abortController.signal,
    );
    totalTimer = setTimeout(abortStream, totalStreamTimeoutMs);
    firstChunkTimer = setTimeout(abortStream, firstChunkTimeoutMs);

    let firstChunk: IteratorResult<string>;

    try {
      firstChunk = await replyStream.next();
    } catch {
      if (clientDisconnected || res.writableEnded || res.destroyed) return;
      return res.status(502).json({
        success: false,
        message: unavailableMessage,
      });
    } finally {
      if (firstChunkTimer) clearTimeout(firstChunkTimer);
    }

    if (clientDisconnected || res.writableEnded || res.destroyed) return;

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
        if (clientDisconnected || res.writableEnded || res.destroyed) break;
        writeChatbotEvent(res, { type: "chunk", text });
      }

      if (clientDisconnected || res.writableEnded || res.destroyed) return;

      if (abortController.signal.aborted) {
        writeChatbotEvent(res, { type: "error", message: unavailableMessage });
      } else {
        writeChatbotEvent(res, { type: "done" });
      }
    } catch {
      if (!clientDisconnected && !res.writableEnded && !res.destroyed) {
        writeChatbotEvent(res, { type: "error", message: unavailableMessage });
      }
    }
  } finally {
    if (firstChunkTimer) clearTimeout(firstChunkTimer);
    if (totalTimer) clearTimeout(totalTimer);
    res.off("close", handleClientClose);
    activeStreams -= 1;
    if (!res.writableEnded && !res.destroyed) {
      res.end();
    }
  }
}
