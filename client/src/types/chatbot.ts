export interface ChatbotStreamEvent {
  type: 'chunk' | 'done' | 'error'
  text?: string
  message?: string
}
