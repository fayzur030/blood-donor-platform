import { API_BASE_URL } from '@/config/env'
import { apiFetch } from '@/lib/api'

const CHATBOT_MESSAGES_URL = `${API_BASE_URL.replace(/\/$/, '')}/chatbot/messages`

interface ChatbotApiResponse {
  success: boolean
  message?: string
}

interface ChatbotStreamEvent {
  type: 'chunk' | 'done' | 'error'
  text?: string
  message?: string
}

export async function sendChatbotMessage(
  message: string,
  onChunk: (text: string) => void
): Promise<void> {
  const response = await apiFetch(CHATBOT_MESSAGES_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  })

  if (!response.ok) {
    const result = (await response.json().catch(() => null)) as
      | ChatbotApiResponse
      | null
    throw new Error(result?.message ?? 'Chatbot response could not be loaded.')
  }

  if (!response.body) {
    throw new Error('Chatbot response could not be loaded.')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let isComplete = false

  const readEvents = () => {
    let separatorIndex = buffer.indexOf('\n\n')
    while (separatorIndex !== -1) {
      const frame = buffer.slice(0, separatorIndex)
      buffer = buffer.slice(separatorIndex + 2)
      const data = frame
        .split('\n')
        .find((line) => line.startsWith('data:'))
        ?.slice(5)
        .trim()

      if (data) {
        const event = JSON.parse(data) as ChatbotStreamEvent
        if (event.type === 'chunk' && event.text) onChunk(event.text)
        if (event.type === 'error') {
          throw new Error(event.message ?? 'Chatbot response could not be loaded.')
        }
        if (event.type === 'done') isComplete = true
      }

      separatorIndex = buffer.indexOf('\n\n')
    }
  }

  while (!isComplete) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    readEvents()
  }

  if (!isComplete) {
    throw new Error('Chatbot response could not be loaded.')
  }
}
