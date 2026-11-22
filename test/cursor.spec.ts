import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FileCursorStore } from '../src/cursor.js'

describe('the file cursor store', () => {
  it('survives a new instance and keeps snowflake ids exact', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'ah-cursor-'))
    const file = join(dir, 'cursor.json')
    const first = new FileCursorStore(file)
    expect(await first.get('chat-1')).toBeUndefined()
    await first.set('chat-1', '1200000000000000001')

    const second = new FileCursorStore(file)
    expect(await second.get('chat-1')).toBe('1200000000000000001')
    const onDisk = JSON.parse(readFileSync(file, 'utf8')) as Record<string, string>
    expect(onDisk['chat-1']).toBe('1200000000000000001')
  })

  it('starts empty rather than failing on a missing file', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'ah-cursor-'))
    expect(await new FileCursorStore(join(dir, 'absent.json')).get('x')).toBeUndefined()
  })
})
