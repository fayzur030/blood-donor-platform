import { Router } from "express";

import { createRateLimiter } from "../../middlewares/rateLimit.js";
import { handleChatbotMessage } from "./chatbot.controller.js";

export const chatbotRouter = Router();

const chatbotRateLimit = createRateLimiter({
  windowMs: 60 * 1000,
  limit: 10,
  message: "Too many chatbot requests. Please try again later.",
  keyPrefix: "ip",
});

chatbotRouter.post("/messages", chatbotRateLimit, handleChatbotMessage);
