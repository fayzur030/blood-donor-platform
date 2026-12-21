import { createAuthClient } from "better-auth/react";
import { jwtClient } from "better-auth/client/plugins";

import { API_BASE_URL } from "@/config/env";

export const authClient = createAuthClient({
  baseURL: `${API_BASE_URL.replace(/\/$/, "")}/auth`,
  plugins: [jwtClient()],
  fetchOptions: {
    credentials: "include",
  },
});
