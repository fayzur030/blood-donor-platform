import cors from "cors";
import express, { type Application, type Request, type Response } from "express";
import { errorHandler } from "./middlewares/errorHandler.js";
import { healthRouter } from "./routes/health.route.js";

export const createApp = (): Application => {
  const app = express();
  const clientUrl = process.env.CLIENT_URL ?? "http://localhost:3000";

  app.use(
    cors({
      origin: clientUrl,
      credentials: true,
    }),
  );
  app.use(express.json());

  app.get("/", (_req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      message: "Blood Donation Platform API is running.",
    });
  });

  app.use("/api/v1/health", healthRouter);

  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      message: "Route not found.",
    });
  });

  app.use(errorHandler);

  return app;
};
