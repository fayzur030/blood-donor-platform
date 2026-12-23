const isProduction = process.env.NODE_ENV === "production";
const configuredApiBaseUrl = process.env.NEXT_PUBLIC_API_URL?.trim();

function isLoopbackUrl(value: string) {
  try {
    return ["localhost", "127.0.0.1", "[::1]"].includes(new URL(value).hostname);
  } catch {
    return false;
  }
}

const productionApiBaseUrl =
  isProduction && configuredApiBaseUrl && isLoopbackUrl(configuredApiBaseUrl)
    ? undefined
    : configuredApiBaseUrl;

export const API_BASE_URL = (
  productionApiBaseUrl ||
  (isProduction
    ? "https://rokto-bondhu-server.vercel.app/api/v1"
    : "http://localhost:5000/api/v1")
).replace(/\/+$/, "");
