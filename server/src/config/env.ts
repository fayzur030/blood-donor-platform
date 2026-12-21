import dotenv from "dotenv";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config({ path: resolve(dirname(fileURLToPath(import.meta.url)), "../../.env") });

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function parseHttpUrl(name: string, value: string): string {
  let parsedUrl: URL;

  try {
    parsedUrl = new URL(value);
  } catch {
    throw new Error(`${name} must be a valid URL.`);
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new Error(`${name} must use HTTP or HTTPS.`);
  }

  return parsedUrl.origin;
}

const port = Number(process.env.PORT ?? 5000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

const betterAuthSecret = requiredEnv("BETTER_AUTH_SECRET");

if (betterAuthSecret.length < 32) {
  throw new Error("BETTER_AUTH_SECRET must be at least 32 characters long.");
}

const mongodbUri = requiredEnv("MONGODB_URI");
const imagebbApiKey = requiredEnv("IMAGEBB_API_KEY");
const stripeSecretKey = requiredEnv("STRIPE_SECRET_KEY");

if (!stripeSecretKey.startsWith("sk_test_")) {
  throw new Error(
    "STRIPE_SECRET_KEY must be a Stripe test-mode secret key.",
  );
}

const stripeWebhookSecret = requiredEnv("STRIPE_WEBHOOK_SECRET");

if (!stripeWebhookSecret.startsWith("whsec_")) {
  throw new Error(
    "STRIPE_WEBHOOK_SECRET must be a Stripe webhook signing secret.",
  );
}

const aiApiKey = requiredEnv("AI_API_KEY");

const isProduction =
  process.env.NODE_ENV === "production" ||
  process.env.VERCEL_ENV === "production";

function configuredOriginOrDefault(
  configuredValue: string | undefined,
  productionDefault: string,
  developmentDefault: string,
) {
  const value = configuredValue?.trim();

  if (!value) return isProduction ? productionDefault : developmentDefault;

  if (isProduction) {
    try {
      const hostname = new URL(value).hostname;
      if (["localhost", "127.0.0.1", "[::1]"].includes(hostname)) {
        return productionDefault;
      }
    } catch {
      // Let parseHttpUrl return the configuration error for malformed values.
    }
  }

  return value;
}
let parsedMongoUri: URL;

try {
  parsedMongoUri = new URL(mongodbUri);
} catch {
  throw new Error("MONGODB_URI must be a valid MongoDB connection string.");
}

if (
  parsedMongoUri.protocol !== "mongodb:" &&
  parsedMongoUri.protocol !== "mongodb+srv:"
) {
  throw new Error("MONGODB_URI must use mongodb:// or mongodb+srv://.");
}

const clientUrl = parseHttpUrl(
  "CLIENT_URL",
  configuredOriginOrDefault(
    process.env.CLIENT_URL,
    "https://rokto-bondhu-client.vercel.app",
    "http://localhost:3000",
  ),
);

const allowedOrigins = Array.from(
  new Set([
    clientUrl,
    "https://rokto-bondhu-client.vercel.app",
    "http://localhost:3000",
  ]),
);

export const env = {
  port,
  nodeEnv: isProduction ? "production" : (process.env.NODE_ENV ?? "development"),
  clientUrl,
  allowedOrigins,
  mongodbUri,
  imagebbApiKey,
  stripeSecretKey,
  stripeWebhookSecret,
  aiApiKey,
  betterAuthSecret,
  betterAuthUrl: parseHttpUrl(
    "BETTER_AUTH_URL",
    configuredOriginOrDefault(
      process.env.BETTER_AUTH_URL,
      "https://rokto-bondhu-server.vercel.app",
      "http://localhost:5000",
    ),
  ),
  authBasePath: "/api/v1/auth",
};
