/**
 * A cursor store on one small JSON file.
 *
 * Adapters need their per-conversation cursor to survive a restart; a single
 * file per adapter is enough at chat volumes, and an atomic replace keeps a
 * crash from leaving a half-written map behind.
 */

import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import type { CursorStore } from './core.js'
import type { UpdateId } from './updateid.js'

export class FileCursorStore implements CursorStore {
  readonly #file: string
  #cache: Map<string, UpdateId> | undefined

  constructor(file: string) {
    this.#file = file
  }

  #load(): Map<string, UpdateId> {
    if (this.#cache !== undefined) return this.#cache
    let records: Record<string, UpdateId> = {}
    try {
      records = JSON.parse(readFileSync(this.#file, 'utf8')) as Record<string, UpdateId>
    } catch {
      // A missing or unreadable file means "nothing accepted yet". Losing the
      // cursor replays at most the last platform batch; refusing to start
      // would be worse.
      records = {}
    }
    this.#cache = new Map(Object.entries(records))
    return this.#cache
  }

  #persist(): void {
    const plain = Object.fromEntries(this.#load().entries())
    mkdirSync(dirname(this.#file), { recursive: true })
    const temporary = `${this.#file}.tmp`
    writeFileSync(temporary, `${JSON.stringify(plain, null, 2)}\n`, { mode: 0o600 })
    renameSync(temporary, this.#file)
  }

  async get(conversation: string): Promise<UpdateId | undefined> {
    return this.#load().get(conversation)
  }

  async set(conversation: string, updateId: UpdateId): Promise<void> {
    this.#load().set(conversation, updateId)
    this.#persist()
  }
}
