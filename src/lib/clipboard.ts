/**
 * Clipboard helpers.
 *
 * Auto-clearing a clipboard is only polite if we do not wipe something the
 * user copied in the meantime, so the clear path reads the clipboard back and
 * only empties it when it still holds the secret we put there.
 */

export type ClearResult = 'cleared' | 'kept' | 'failed' | 'unsupported'

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export async function clearClipboardIfUnchanged(expected: string): Promise<ClearResult> {
  const clipboard = navigator.clipboard
  if (!clipboard) return 'unsupported'

  try {
    const current = await clipboard.readText()
    if (current !== expected) return 'kept'
    await clipboard.writeText('')
    return 'cleared'
  } catch {
    // readText needs a permission prompt in some browsers and is unavailable in
    // others. Fall back to an unconditional clear: the user asked for the
    // secret not to linger, which outweighs preserving an unrelated copy.
    try {
      await clipboard.writeText('')
      return 'cleared'
    } catch {
      return 'failed'
    }
  }
}
