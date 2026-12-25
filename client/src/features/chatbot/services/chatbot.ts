import { API_BASE_URL } from '@/config/env'
import { apiFetch } from '@/lib/api'
import type { ChatbotStreamEvent } from '@/types/chatbot'

const CHATBOT_MESSAGES_URL = `${API_BASE_URL}/chatbot/messages`
const CHATBOT_ERROR_MESSAGE = 'Chatbot response could not be loaded.'
const FRAME_SEPARATOR = /\r?\n\r?\n/

interface ChatbotApiResponse {
  success: boolean
  message?: string
}

async function throwIfResponseFailed(response: Response): Promise<void> {
  if (response.ok) return

  const result = (await response.json().catch(() => null)) as
    | ChatbotApiResponse
    | null

  throw new Error(result?.message ?? CHATBOT_ERROR_MESSAGE)
}

function parseStreamFrame(frame: string): ChatbotStreamEvent | null {
  const data = frame
    .split(/\r?\n/)
    .find((line) => line.startsWith('data:'))
    ?.slice(5)
    .trim()

  if (!data) return null

  return JSON.parse(data) as ChatbotStreamEvent
}

function handleStreamEvent(
  event: ChatbotStreamEvent,
  onChunk: (text: string) => void
): boolean {
  if (event.type === 'chunk' && event.text) {
    onChunk(event.text)
  }

  if (event.type === 'error') {
    throw new Error(event.message ?? CHATBOT_ERROR_MESSAGE)
  }

  return event.type === 'done'
}

async function cancelReader(
  reader: ReadableStreamDefaultReader<Uint8Array>
): Promise<void> {
  try {
    await reader.cancel()
  } catch {
    // Ignore cancellation errors during cleanup.
  }
}

function throwIfAborted(signal?: AbortSignal): void {
  if (!signal?.aborted) return

  const error =
    signal.reason ?? new DOMException('The operation was aborted.', 'AbortError')
  throw error
}

async function readStream(
  response: Response,
  onChunk: (text: string) => void,
  signal?: AbortSignal
): Promise<void> {
  throwIfAborted(signal)

  if (!response.body) {
    throw new Error(CHATBOT_ERROR_MESSAGE)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let isComplete = false
  let isStreamFinished = false

  const handleAbort = () => {
    void cancelReader(reader)
  }

  signal?.addEventListener('abort', handleAbort, { once: true })

  try {
    while (!isComplete) {
      throwIfAborted(signal)

      const { value, done } = await reader.read()
      throwIfAborted(signal)

      if (done) {
        isStreamFinished = true
        break
      }

      buffer += decoder.decode(value, { stream: true })

      let separator = FRAME_SEPARATOR.exec(buffer)
      while (separator) {
        const frame = buffer.slice(0, separator.index)
        buffer = buffer.slice(separator.index + separator[0].length)

        const event = parseStreamFrame(frame)
        if (event && handleStreamEvent(event, onChunk)) {
          isComplete = true
          break
        }

        separator = FRAME_SEPARATOR.exec(buffer)
      }
    }

    if (!isComplete) {
      throw new Error(CHATBOT_ERROR_MESSAGE)
    }
  } finally {
    signal?.removeEventListener('abort', handleAbort)

    if (!isStreamFinished) {
      await cancelReader(reader)
    }

    reader.releaseLock()
  }
}

export async function sendChatbotMessage(
  message: string,
  onChunk: (text: string) => void,
  locale?: string,
  signal?: AbortSignal
): Promise<void> {
  throwIfAborted(signal)

  const response = await apiFetch(CHATBOT_MESSAGES_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(locale ? { message, locale } : { message }),
    ...(signal ? { signal } : {}),
  })

  await throwIfResponseFailed(response)
  await readStream(response, onChunk, signal)
}
