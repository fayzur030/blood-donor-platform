import type { ApiResponse } from '@/types/api'

export async function parseApiResponse<T>(
  response: Response,
  fallbackMessage: string,
  createError: (
    message: string,
    statusCode: number,
    fieldErrors?: Record<string, string>
  ) => Error
): Promise<T> {
  const result = (await response.json().catch(() => null)) as
    | ApiResponse<T>
    | null

  if (!response.ok || !result?.success) {
    throw createError(
      result?.message ?? fallbackMessage,
      response.status,
      result?.errors
    )
  }

  return result.data as T
}
