import { authClient } from "@/lib/auth-client";

/**
 * Small fetch wrapper that adds the current Better Auth JWT to the request
 * as an `Authorization: Bearer <token>` header. Cookies are still sent so
 * the existing cookie-based authentication keeps working.
 */
export async function apiFetch(
  url: string,
  options: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(options.headers);

  try {
    const { data } = await authClient.token();

    if (data?.token) {
      headers.set("Authorization", `Bearer ${data.token}`);
    }
  } catch {
    // If no token is available, continue without the Authorization header.
  }

  return fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });
}
