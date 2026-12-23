import { createAuthClient } from "better-auth/react";
import { jwtClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  // Better Auth's default /api/auth path is forwarded by the Next.js route.
  // This keeps its HttpOnly session cookie on the frontend origin for Proxy.
  plugins: [jwtClient()],
  fetchOptions: {
    credentials: "include",
  },
});
