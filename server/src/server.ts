import { createApp } from "./app.js";
import { connectDatabase } from "./config/database.js";
import { env } from "./config/env.js";

async function startServer() {
  await connectDatabase();

  const app = createApp();

  app.listen(env.port, () => {
    console.log(`Server is running on port ${env.port}`);
  });
}

startServer().catch(() => {
  console.error(
    "Server startup failed. Check the required environment configuration and database availability.",
  );
  process.exitCode = 1;
});
