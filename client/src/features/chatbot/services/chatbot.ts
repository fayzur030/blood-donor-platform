import { API_BASE_URL } from '@/config/env'
import { apiFetch } from '@/lib/api'

const CHATBOT_MESSAGES_URL = `${API_BASE_URL.replace(/\/$/, '')}/chatbot/messages`

interface ChatbotApiResponse {
  success: boolean
  message?: string
  data?: { reply: string }
}

export async function sendChatbotMessage(message: string): Promise<string> {
  const response = await apiFetch(CHATBOT_MESSAGES_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  })
  const result = (await response.json().catch(() => null)) as
    | ChatbotApiResponse
    | null

  if (
    !response.ok ||
    !result?.success ||
    typeof result.data?.reply !== 'string' ||
    !result.data.reply.trim()
  ) {
    throw new Error(result?.message ?? 'Chatbot response could not be loaded.')
  }

  return result.data.reply
}
