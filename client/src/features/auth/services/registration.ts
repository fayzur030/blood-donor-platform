import { API_BASE_URL } from "@/config/env";
import { requestJson } from "@/lib/api-request";
import type { RegisterAccountInput } from "@/types/user";

export class RegistrationApiError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = "RegistrationApiError";
  }
}

export async function uploadRegistrationAvatar(file: File): Promise<string> {
  const data = await requestJson<{ avatar: string } | undefined>(
    `${API_BASE_URL}/users/avatar`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": file.type,
      },
      body: file,
    },
    "The request could not be completed.",
    RegistrationApiError,
    false,
  );

  if (!data?.avatar) {
    throw new Error("The avatar upload did not return an image URL.");
  }

  return data.avatar;
}

export async function registerAccount(
  registration: RegisterAccountInput,
): Promise<void> {
  await requestJson<unknown>(
    `${API_BASE_URL}/users/register`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(registration),
    },
    "The request could not be completed.",
    RegistrationApiError,
    false,
  );
}
