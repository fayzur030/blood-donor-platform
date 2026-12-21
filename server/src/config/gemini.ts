import { GoogleGenAI } from "@google/genai";

import { env } from "./env.js";

export const geminiFlashModel = "gemini-3.5-flash-lite";

export const gemini = new GoogleGenAI({ apiKey: env.aiApiKey });
