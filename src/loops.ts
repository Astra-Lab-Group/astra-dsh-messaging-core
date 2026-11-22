/**
 * Loops for gateway-style adapters.
 *
 * Polling adapters (Telegram, Matrix) ask the platform for updates; gateway
 * adapters (Discord, QQ) hold one connection open and buffer what arrives. Both
 * end up calling the same dispatch pass, so only the loop differs.
 */

import type { Allowlist, ConversationQueue, CursorStore, HostPort, PlatformAdapter } from './core.js'
import { dispatchOnce } from './dispatch.js'

export interface ConnectLoopOptions {
  readonly allowlist: Allowlist
  readonly cursor: CursorStore
  readonly queue: ConversationQueue
  readonly host: HostPort
  /** Milliseconds between polls of the adapter's buffer. */
  readonly intervalMs?: number
  readonly signal?: AbortSignal
  readonly onError?: (error: unknown) => void
  /** Milliseconds to wait before reconnecting after a dropped gateway. */
  readonly reconnectMs?: number
}

/** An adapter that owns a connection rather than answering poll requests. */
export interface ConnectingAdapter extends PlatformAdapter {
  connect(signal?: AbortSignal): Promise<void>
  close(): void
}

export async function runConnectLoop(
  adapter: ConnectingAdapter,
  options: ConnectLoopOptions,
): Promise<void> {
  const interval = options.intervalMs ?? 1000
  const reconnect = options.reconnectMs ?? 5000
  let connected = false
  while (options.signal?.aborted !== true) {
    if (!connected) {
      try {
        await adapter.connect(options.signal)
        connected = true
      } catch (error) {
        options.onError?.(error)
        await new Promise((resolve) => setTimeout(resolve, reconnect))
        continue
      }
    }
    try {
      await dispatchOnce({
        adapter,
        allowlist: options.allowlist,
        cursor: options.cursor,
        queue: options.queue,
        host: options.host,
      })
    } catch (error) {
      options.onError?.(error)
      // A dispatch failure does not mean the gateway died; keep the loop.
    }
    await new Promise((resolve) => setTimeout(resolve, interval))
  }
  adapter.close()
}
