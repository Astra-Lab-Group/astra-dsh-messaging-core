/**
 * The shared messaging core.
 *
 * Every platform adapter needs the same handful of behaviours; this module owns
 * them so an adapter is only a protocol translation. Nothing here knows a
 * platform's API, and nothing here keeps a session: the mapping lives in the
 * Protocol Host.
 */

import type { UpdateId } from './updateid.js'

/** One inbound message, already normalised by an adapter. */
export interface InboundMessage {
  /** Platform conversation id, e.g. a Telegram chat id. */
  readonly conversation: string
  /** Monotonic platform update id, used for deduplication. */
  readonly updateId: UpdateId
  /** Sender identity, used for admission. */
  readonly sender: string
  readonly text: string
}

/** What the core needs from the Protocol Host. */
export interface HostPort {
  ensureSession(protocol: string, conversation: string): Promise<string>
  prompt(protocol: string, conversation: string, text: string): Promise<string>
}

/** Persistence the core needs: a cursor per conversation. */
export interface CursorStore {
  get(conversation: string): Promise<UpdateId | undefined>
  set(conversation: string, updateId: UpdateId): Promise<void>
}

/**
 * Admission. Default deny: a conversation or sender is served only when the
 * allowlist names it. An empty allowlist serves nobody.
 */
export class Allowlist {
  readonly #entries: ReadonlySet<string>
  readonly #mode: 'conversation' | 'sender'

  constructor(entries: readonly string[], mode: 'conversation' | 'sender' = 'sender') {
    this.#entries = new Set(entries.map((entry) => entry.trim()).filter((entry) => entry.length > 0))
    this.#mode = mode
  }

  get size(): number {
    return this.#entries.size
  }

  admits(message: Pick<InboundMessage, 'conversation' | 'sender'>): boolean {
    const key = this.#mode === 'sender' ? message.sender : message.conversation
    return this.#entries.has(key)
  }
}

/** Deterministic splitting that respects a platform cap. */
export function splitText(text: string, limit: number): string[] {
  if (limit <= 0) throw new Error('splitText: limit must be positive')
  if (text.length <= limit) return [text]
  const pieces: string[] = []
  let rest = text
  while (rest.length > limit) {
    const window = rest.slice(0, limit)
    // Prefer a paragraph, then a line, then a space — all inside the cap.
    const breakAt = Math.max(window.lastIndexOf('\n\n'), window.lastIndexOf('\n'), window.lastIndexOf(' '))
    const cut = breakAt > limit / 2 ? breakAt + 1 : limit
    pieces.push(rest.slice(0, cut))
    rest = rest.slice(cut)
  }
  if (rest.length > 0) pieces.push(rest)
  return pieces
}

/** Honour a platform's rate-limit hint instead of inventing a sleep. */
export function retryDelayMs(hintSeconds: number | undefined, fallbackMs = 1000): number {
  if (hintSeconds === undefined || !Number.isFinite(hintSeconds) || hintSeconds < 0) return fallbackMs
  return Math.min(Math.ceil(hintSeconds * 1000), 60_000)
}

/** One in-flight turn per conversation; later messages queue behind it. */
export class ConversationQueue {
  readonly #tails = new Map<string, Promise<unknown>>()

  run<T>(conversation: string, work: () => Promise<T>): Promise<T> {
    const previous = this.#tails.get(conversation) ?? Promise.resolve()
    const next = previous.then(work, work)
    // Keep the chain alive but never let a rejection poison it.
    this.#tails.set(conversation, next.catch(() => undefined))
    return next
  }

  /** Number of conversations with work in flight (test and status aid). */
  get active(): number {
    return this.#tails.size
  }
}

/** What a platform adapter implements. */
export interface PlatformAdapter {
  readonly protocol: string
  /** Fetch and normalise new messages; the adapter owns the platform protocol. */
  poll(signal?: AbortSignal): Promise<InboundMessage[]>
  /** Deliver one chunk of text. */
  send(conversation: string, text: string): Promise<void>
  /** Maximum characters per outbound message on this platform. */
  readonly messageLimit: number
}
