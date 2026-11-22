import { describe, expect, it } from 'vitest'
import {
  Allowlist,
  ConversationQueue,
  compareUpdateIds,
  isNewer,
  retryDelayMs,
  splitText,
} from '../src/index.js'
import type { CursorStore, HostPort, InboundMessage, PlatformAdapter, UpdateId } from '../src/index.js'
import { dispatchOnce } from '../src/dispatch.js'

function memoryCursor(): CursorStore & { seen: Map<string, UpdateId> } {
  const seen = new Map<string, UpdateId>()
  return {
    seen,
    get: async (conversation) => seen.get(conversation),
    set: async (conversation, updateId) => {
      seen.set(conversation, updateId)
    },
  }
}

function adapter(messages: InboundMessage[], limit = 4096): PlatformAdapter & { sent: string[] } {
  const sent: string[] = []
  return {
    protocol: 'test',
    messageLimit: limit,
    sent,
    poll: async () => messages,
    send: async (_conversation, text) => {
      sent.push(text)
    },
  }
}

function host(reply = 'ok'): HostPort & { prompts: string[] } {
  const prompts: string[] = []
  return {
    prompts,
    ensureSession: async () => 'session-1',
    prompt: async (_protocol, _conversation, text) => {
      prompts.push(text)
      return reply
    },
  }
}

const msg = (over: Partial<InboundMessage> = {}): InboundMessage => ({
  conversation: 'chat-1',
  updateId: 1,
  sender: 'user-1',
  text: 'hello',
  ...over,
})

describe('admission', () => {
  it('serves nobody when the allowlist is empty', () => {
    expect(new Allowlist([]).admits(msg())).toBe(false)
  })

  it('matches the sender or the conversation according to its mode', () => {
    expect(new Allowlist(['user-1']).admits(msg())).toBe(true)
    expect(new Allowlist(['chat-1'], 'conversation').admits(msg())).toBe(true)
    expect(new Allowlist(['chat-1']).admits(msg())).toBe(false)
  })
})

describe('splitting', () => {
  it('leaves short text alone and splits long text deterministically', () => {
    expect(splitText('short', 10)).toEqual(['short'])
    const long = `${'a'.repeat(30)}\n${'b'.repeat(30)}`
    const once = splitText(long, 40)
    const twice = splitText(long, 40)
    expect(once).toEqual(twice)
    expect(once.every((piece) => piece.length <= 40)).toBe(true)
    expect(once.join('')).toBe(long)
  })
})

describe('backoff', () => {
  it('honours the platform hint and falls back when absent', () => {
    expect(retryDelayMs(2)).toBe(2000)
    expect(retryDelayMs(undefined)).toBe(1000)
    expect(retryDelayMs(-1)).toBe(1000)
    expect(retryDelayMs(999)).toBe(60_000)
  })
})

describe('per-conversation queue', () => {
  it('runs one turn at a time and keeps going after a failure', async () => {
    const queue = new ConversationQueue()
    const order: string[] = []
    const first = queue.run('c', async () => {
      order.push('first-start')
      await new Promise((resolve) => setTimeout(resolve, 10))
      order.push('first-end')
    })
    const failing = queue.run('c', async () => {
      order.push('second')
      throw new Error('boom')
    })
    const third = queue.run('c', async () => {
      order.push('third')
    })
    await first
    await expect(failing).rejects.toThrow('boom')
    await third
    expect(order).toEqual(['first-start', 'first-end', 'second', 'third'])
  })
})

describe('update id ordering', () => {
  it('orders numbers, numeric strings (snowflakes) and text ids without losing precision', () => {
    expect(compareUpdateIds(2, 1)).toBeGreaterThan(0)
    // Two Discord snowflakes that differ only beyond the safe-integer range.
    expect(compareUpdateIds('1200000000000000001', '1200000000000000000')).toBeGreaterThan(0)
    expect(compareUpdateIds('1200000000000000000', '1200000000000000001')).toBeLessThan(0)
    expect(compareUpdateIds(5, '5')).toBe(0)
    expect(isNewer('10', '9')).toBe(true)
    expect(isNewer('9', '10')).toBe(false)
    expect(isNewer('anything', undefined)).toBe(true)
  })
})

describe('one dispatch pass', () => {
  it('answers an admitted message, chunks the reply, and dedupes a replay', async () => {
    const cursor = memoryCursor()
    const a = adapter([msg()], 2)
    const h = host('abcd')
    const deps = {
      adapter: a,
      allowlist: new Allowlist(['user-1']),
      cursor,
      queue: new ConversationQueue(),
      host: h,
    }
    const report = await dispatchOnce(deps)
    expect(report).toEqual({ seen: 1, admitted: 1, deduped: 0, answered: 1 })
    expect(a.sent).toEqual(['ab', 'cd'])
    expect(h.prompts).toEqual(['hello'])

    // The same update arrives again: the cursor refuses it.
    const replay = await dispatchOnce({ ...deps, adapter: adapter([msg()], 2) })
    expect(replay).toEqual({ seen: 1, admitted: 1, deduped: 1, answered: 0 })
  })

  it('ignores an unlisted sender entirely', async () => {
    const a = adapter([msg({ sender: 'stranger' })])
    const h = host()
    const report = await dispatchOnce({
      adapter: a,
      allowlist: new Allowlist(['user-1']),
      cursor: memoryCursor(),
      queue: new ConversationQueue(),
      host: h,
    })
    expect(report).toEqual({ seen: 1, admitted: 0, deduped: 0, answered: 0 })
    expect(a.sent).toEqual([])
    expect(h.prompts).toEqual([])
  })
})
