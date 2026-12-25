import { beforeEach, describe, expect, it, vi } from 'vitest'

import { sendChatbotMessage } from './chatbot'

const { mockApiFetch } = vi.hoisted(() => ({
  mockApiFetch: vi.fn(),
}))

vi.mock('@/lib/api', () => ({
  apiFetch: mockApiFetch,
}))

function createSseResponse(
  chunks: string[],
  options: { close?: boolean } = {}
) {
  const encoder = new TextEncoder()
  const cancel = vi.fn()

  const stream = new ReadableStream<Uint8Array>({
    start(streamController) {
      for (const chunk of chunks) {
        streamController.enqueue(encoder.encode(chunk))
      }
      if (options.close) streamController.close()
    },
    cancel,
  })

  return {
    response: new Response(stream, { status: 200 }),
    cancel,
  }
}

describe('sendChatbotMessage', () => {
  beforeEach(() => {
    mockApiFetch.mockReset()
  })

  it('streams a successful message response', async () => {
    const { response } = createSseResponse(
      [
        'data: {"type":"chunk","text":"Hello"}\n\n',
        'data: {"type":"done"}\n\n',
      ],
      { close: true }
    )
    mockApiFetch.mockResolvedValue(response)
    const onChunk = vi.fn()

    await sendChatbotMessage('Hello', onChunk)

    expect(onChunk).toHaveBeenCalledTimes(1)
    expect(onChunk).toHaveBeenCalledWith('Hello')
    expect(mockApiFetch).toHaveBeenCalledWith(
      expect.stringContaining('/chatbot/messages'),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Hello' }),
      }
    )
  })

  it('sends the selected locale with the message', async () => {
    const { response } = createSseResponse(
      ['data: {"type":"chunk","text":"হ্যালো"}\n\n', 'data: {"type":"done"}\n\n'],
      { close: true }
    )
    mockApiFetch.mockResolvedValue(response)

    await sendChatbotMessage('রক্তদান', vi.fn(), 'bn')

    expect(mockApiFetch).toHaveBeenCalledWith(
      expect.stringContaining('/chatbot/messages'),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'রক্তদান', locale: 'bn' }),
      }
    )
  })

  it('handles multiple chunks, split frames, and both separators', async () => {
    const { response } = createSseResponse(
      [
        'data: {"type":"chunk","te',
        'xt":"Hello "}\n\n',
        ': keep-alive\n\n',
        'data: {"type":"chunk","text":"world"}\r\n\r',
        '\ndata: {"type":"done"}\r\n\r\n',
      ],
      { close: true }
    )
    mockApiFetch.mockResolvedValue(response)
    const onChunk = vi.fn()

    await sendChatbotMessage('Hello', onChunk)

    expect(onChunk.mock.calls).toEqual([['Hello '], ['world']])
  })

  it('stops on the done event without waiting for the stream to close', async () => {
    const { response, cancel } = createSseResponse([
      'data: {"type":"chunk","text":"Hello"}\n\n',
      'data: {"type":"done"}\n\n',
    ])
    mockApiFetch.mockResolvedValue(response)
    const onChunk = vi.fn()

    await sendChatbotMessage('Hello', onChunk)

    expect(onChunk).toHaveBeenCalledWith('Hello')
    expect(cancel).toHaveBeenCalled()
  })

  it('throws the server error message from a failed response', async () => {
    mockApiFetch
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: false,
            message: 'The chatbot is busy. Please try again shortly.',
          }),
          { status: 429 }
        )
      )
      .mockResolvedValueOnce(new Response('Server error', { status: 500 }))

    await expect(sendChatbotMessage('Hello', vi.fn())).rejects.toThrow(
      'The chatbot is busy. Please try again shortly.'
    )
    await expect(sendChatbotMessage('Hello', vi.fn())).rejects.toThrow(
      'Chatbot response could not be loaded.'
    )
  })

  it('rejects malformed frames and cancels the reader', async () => {
    const { response, cancel } = createSseResponse(['data: {not-json}\n\n'])
    mockApiFetch.mockResolvedValue(response)

    await expect(sendChatbotMessage('Hello', vi.fn())).rejects.toBeInstanceOf(
      SyntaxError
    )

    expect(cancel).toHaveBeenCalled()
    const reader = response.body?.getReader()
    expect(reader).toBeDefined()
    reader?.releaseLock()
  })

  it('rejects early stream termination without a done event', async () => {
    const { response } = createSseResponse(
      ['data: {"type":"chunk","text":"Partial"}\n\n'],
      { close: true }
    )
    mockApiFetch.mockResolvedValue(response)
    const onChunk = vi.fn()

    await expect(sendChatbotMessage('Hello', onChunk)).rejects.toThrow(
      'Chatbot response could not be loaded.'
    )

    expect(onChunk).toHaveBeenCalledWith('Partial')
    const reader = response.body?.getReader()
    expect(reader).toBeDefined()
    reader?.releaseLock()
  })

  it('rejects immediately when the signal is already aborted', async () => {
    const controller = new AbortController()
    controller.abort()

    await expect(
      sendChatbotMessage('Hello', vi.fn(), 'en', controller.signal)
    ).rejects.toMatchObject({ name: 'AbortError' })

    expect(mockApiFetch).not.toHaveBeenCalled()
  })

  it('cancels the reader when aborted while streaming', async () => {
    const controller = new AbortController()
    const cancel = vi.fn()
    let markReadStarted = () => {}
    const readStarted = new Promise<void>((resolve) => {
      markReadStarted = resolve
    })
    const stream = new ReadableStream<Uint8Array>(
      {
        pull() {
          markReadStarted()
        },
        cancel,
      },
      { highWaterMark: 0 }
    )
    const response = new Response(stream, { status: 200 })
    mockApiFetch.mockResolvedValue(response)

    const promise = sendChatbotMessage('Hello', vi.fn(), 'en', controller.signal)
    await readStarted
    controller.abort()

    await expect(promise).rejects.toMatchObject({ name: 'AbortError' })

    expect(mockApiFetch).toHaveBeenCalledWith(
      expect.stringContaining('/chatbot/messages'),
      expect.objectContaining({ signal: controller.signal })
    )
    expect(cancel).toHaveBeenCalled()
    const reader = response.body?.getReader()
    expect(reader).toBeDefined()
    reader?.releaseLock()
  })
})
