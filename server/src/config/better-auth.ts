import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { jwt } from "better-auth/plugins";

import { authDatabase } from "./database.js";
import { env } from "./env.js";

export const auth = betterAuth({
  appName: "Blood Donation Platform",
  baseURL: env.betterAuthUrl,
  basePath: env.authBasePath,
  secret: env.betterAuthSecret,
  trustedOrigins: [env.clientUrl],
  database: mongodbAdapter(authDatabase),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
  },
  plugins: [jwt()],
});
