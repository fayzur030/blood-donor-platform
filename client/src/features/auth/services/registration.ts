import { API_BASE_URL } from "@/config/env";

export interface RegisterAccountInput {
  name: string;
  email: string;
  password: string;
  avatar: string;
  bloodGroup: string;
  district: string;
  upazila: string;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

export class RegistrationApiError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = "RegistrationApiError";
  }
}

async function readResponse<T>(response: Response): Promise<ApiResponse<T>> {
  const result = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !result?.success) {
    throw new RegistrationApiError(
      result?.message ?? "The request could not be completed.",
      response.status,
    );
  }

  return result;
}

export async function uploadRegistrationAvatar(file: File): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/users/avatar`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": file.type,
    },
    body: file,
  });
  const result = await readResponse<{ avatar: string }>(response);

  if (!result.data?.avatar) {
    throw new Error("The avatar upload did not return an image URL.");
  }

  return result.data.avatar;
}

export async function registerAccount(
  registration: RegisterAccountInput,
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/users/register`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(registration),
  });

  await readResponse<unknown>(response);
}
