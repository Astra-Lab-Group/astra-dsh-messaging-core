/**
 * Platform update ids.
 *
 * Some platforms number updates with small integers (Telegram), some with
 * millisecond timestamps (Matrix), some with 64-bit snowflakes (Discord) that
 * exceed the safe-integer range. The core therefore carries the id as
 * `number | string` and compares it through one helper.
 */

export type UpdateId = number | string

/**
 * Order two update ids. Numeric ids (including numeric strings such as
 * snowflakes) compare as big integers; anything else compares as text. Returns
 * a negative number when `a` is older than `b`.
 */
export function compareUpdateIds(a: UpdateId, b: UpdateId): number {
  const left = asBigInt(a)
  const right = asBigInt(b)
  if (left !== undefined && right !== undefined) {
    if (left === right) return 0
    return left < right ? -1 : 1
  }
  const leftText = String(a)
  const rightText = String(b)
  if (leftText === rightText) return 0
  return leftText < rightText ? -1 : 1
}

function asBigInt(value: UpdateId): bigint | undefined {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return undefined
    return BigInt(Math.trunc(value))
  }
  const trimmed = value.trim()
  if (!/^-?\d+$/.test(trimmed)) return undefined
  return BigInt(trimmed)
}

/** Whether an id is newer than the last accepted one (or there is no last). */
export function isNewer(updateId: UpdateId, last: UpdateId | undefined): boolean {
  if (last === undefined) return true
  return compareUpdateIds(updateId, last) > 0
}
