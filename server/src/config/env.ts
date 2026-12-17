import "dotenv/config";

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

export const env = {
  port,
  nodeEnv: process.env.NODE_ENV ?? "development",
  clientUrl: parseHttpUrl(
    "CLIENT_URL",
    process.env.CLIENT_URL ?? "http://localhost:3000",
  ),
  mongodbUri,
  imagebbApiKey,
  betterAuthSecret,
  betterAuthUrl: parseHttpUrl(
    "BETTER_AUTH_URL",
    process.env.BETTER_AUTH_URL ?? "http://localhost:5000",
  ),
  authBasePath: "/api/v1/auth",
};
