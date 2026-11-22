import type { Allowlist, ConversationQueue, CursorStore, HostPort, PlatformAdapter } from './core.js'
import { splitText } from './core.js'
import { isNewer } from './updateid.js'

export interface DispatchDeps {
  readonly adapter: PlatformAdapter
  readonly allowlist: Allowlist
  readonly cursor: CursorStore
  readonly queue: ConversationQueue
  readonly host: HostPort
}

export interface DispatchReport {
  readonly seen: number
  readonly admitted: number
  readonly deduped: number
  readonly answered: number
}

/**
 * One pass: poll, admit, dedupe, answer.
 *
 * The cursor advances *before* the turn runs, so a crash mid-turn does not
 * replay the user's message on restart. That is at-most-once delivery: the
 * trade is deliberate — a repeated answer is worse than a missing one for a
 * chat surface, and the session log still holds whatever ran.
 */
export async function dispatchOnce(deps: DispatchDeps): Promise<DispatchReport> {
  const { adapter, allowlist, cursor, queue, host } = deps
  const messages = await adapter.poll()
  let admitted = 0
  let deduped = 0
  let answered = 0

  for (const message of messages) {
    if (!allowlist.admits(message)) continue
    admitted += 1
    const last = await cursor.get(message.conversation)
    if (!isNewer(message.updateId, last)) {
      deduped += 1
      continue
    }
    await cursor.set(message.conversation, message.updateId)
    await queue.run(message.conversation, async () => {
      await host.ensureSession(adapter.protocol, message.conversation)
      const reply = await host.prompt(adapter.protocol, message.conversation, message.text)
      for (const piece of splitText(reply, adapter.messageLimit)) {
        await adapter.send(message.conversation, piece)
      }
      answered += 1
    })
  }

  return { seen: messages.length, admitted, deduped, answered }
}
