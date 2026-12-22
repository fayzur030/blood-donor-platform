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

function isLocalhostHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/\.$/, "");

  return (
    normalized === "localhost" ||
    normalized.endsWith(".localhost") ||
    normalized.startsWith("127.") ||
    normalized === "0.0.0.0" ||
    normalized === "[::1]" ||
    normalized === "::1" ||
    normalized === "[::]"
  );
}

function getConfiguredOrigin(name: string, developmentDefault: string): string {
  const configuredValue = process.env[name]?.trim();

  if (!configuredValue) {
    if (isProduction) {
      throw new Error(`Missing required environment variable: ${name}`);
    }

    return parseHttpUrl(name, developmentDefault);
  }

  const origin = parseHttpUrl(name, configuredValue);

  if (isProduction && isLocalhostHostname(new URL(origin).hostname)) {
    throw new Error(`${name} must not use a localhost origin in production.`);
  }

  return origin;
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

const clientUrl = getConfiguredOrigin(
  "CLIENT_URL",
  "http://localhost:3000",
);
const betterAuthUrl = getConfiguredOrigin(
  "BETTER_AUTH_URL",
  "http://localhost:5000",
);
const allowedOrigins = isProduction
  ? [clientUrl]
  : Array.from(new Set([clientUrl, "http://localhost:3000"]));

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
  betterAuthUrl,
  authBasePath: "/api/v1/auth",
};
