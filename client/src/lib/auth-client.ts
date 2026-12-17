import { createAuthClient } from "better-auth/react";

import { API_BASE_URL } from "@/config/env";

export const authClient = createAuthClient({
  baseURL: `${API_BASE_URL.replace(/\/$/, "")}/auth`,
  fetchOptions: {
    credentials: "include",
  },
});
