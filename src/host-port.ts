/**
 * The bridge from the core's `HostPort` to the Protocol Host contract.
 *
 * Kept in the core so every adapter maps the same two calls the same way: the
 * Host's key is an object, the core's is a pair; the Host answers with a turn
 * result, the core wants the reply text.
 */

import type { HostPort } from './core.js'

/** The slice of the Protocol Host the adapters need. */
export interface HostLike {
  ensureSession(
    key: { protocol: string; externalId: string },
    firstPrompt?: string,
  ): Promise<string>
  prompt(
    key: { protocol: string; externalId: string },
    request: { message: string },
  ): Promise<{ state: string; replyText?: string; errorMessage?: string }>
}

export function hostPort(host: HostLike): HostPort {
  return {
    ensureSession: (protocol, conversation) =>
      host.ensureSession({ protocol, externalId: conversation }),
    prompt: async (protocol, conversation, text) => {
      const result = await host.prompt({ protocol, externalId: conversation }, { message: text })
      return result.replyText ?? result.errorMessage ?? ''
    },
  }
}
