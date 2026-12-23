import type { ApiResponse } from '@/types/api'

export async function parseApiResponse<T>(
  response: Response,
  fallbackMessage: string,
  createError: (
    message: string,
    statusCode: number,
    fieldErrors?: Record<string, string>
  ) => Error,
  requireData = false
): Promise<T> {
  const result = (await response.json().catch(() => null)) as
    | ApiResponse<T>
    | null

  if (!response.ok || !result?.success || (requireData && !result.data)) {
    throw createError(
      result?.message ?? fallbackMessage,
      response.status,
      result?.errors
    )
  }

  return result.data as T
}
