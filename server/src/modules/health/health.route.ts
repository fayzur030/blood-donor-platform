import { Router, type Request, type Response } from "express";
import { env } from "../../config/env.js";

export const healthRouter = Router();

healthRouter.get("/", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Server is healthy.",
    data: {
      status: "ok",
      environment: env.nodeEnv,
      timestamp: new Date().toISOString(),
    },
  });
});
