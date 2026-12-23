import { apiFetch } from '@/lib/api'
import { parseApiResponse } from '@/lib/api-response'

type ApiErrorConstructor = new (
  message: string,
  statusCode: number,
  fieldErrors?: Record<string, string>
) => Error

export async function requestJson<T>(
  url: string,
  options: RequestInit,
  fallbackMessage: string,
  ErrorClass: ApiErrorConstructor,
  requiresAuth = true,
  requireData = false
): Promise<T> {
  // Protected requests use apiFetch so they include the JWT.
  // Public requests keep using plain fetch.
  const response = requiresAuth
    ? await apiFetch(url, options)
    : await fetch(url, options)

  return parseApiResponse(
    response,
    fallbackMessage,
    (message, statusCode, fieldErrors) =>
      new ErrorClass(message, statusCode, fieldErrors),
    requireData
  )
}
