import { Router } from "express";

import { handleChatbotMessage } from "./chatbot.controller.js";

export const chatbotRouter = Router();

chatbotRouter.post("/messages", handleChatbotMessage);
