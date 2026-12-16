import { useEffect, useId, useState } from 'react'
import {
  DEFAULT_OPTIONS,
  MAX_LENGTH,
  MIN_LENGTH,
  generatePassword,
  passwordEntropyBits,
  type GeneratorOptions,
} from '../lib/generator'
import {
  DEFAULT_PASSPHRASE,
  MAX_WORDS,
  MIN_WORDS,
  generatePassphrase,
  passphraseEntropy,
  type PassphraseOptions,
} from '../lib/passphrase'
import { entropyTier, formatBits } from '../lib/entropy'
import { WORD_LIST_SIZE } from '../lib/wordlist'
import { Card, Segmented, Slider, Toggle } from './ui'
import { useClipboard } from './useClipboard'

type Mode = 'password' | 'passphrase'

const MODES = [
  { value: 'password', label: 'Password' },
  { value: 'passphrase', label: 'Passphrase' },
] as const

const TIER_STYLES: Record<string, string> = {
  weak: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  fair: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  strong: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  excellent: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
}

export default function GenerateTab() {
  const ids = { length: useId(), words: useId(), separator: useId() }
  const [mode, setMode] = useState<Mode>('password')
  const [options, setOptions] = useState<GeneratorOptions>(DEFAULT_OPTIONS)
  const [passphraseOptions, setPassphraseOptions] =
    useState<PassphraseOptions>(DEFAULT_PASSPHRASE)
  const [secret, setSecret] = useState(() => generatePassword(DEFAULT_OPTIONS))
  const [revealed, setRevealed] = useState(false)
  const clipboard = useClipboard()

  // Regenerate on every configuration change so the shown value always matches
  // the controls above it.
  useEffect(() => {
    setSecret(
      mode === 'password'
        ? generatePassword(options)
        : generatePassphrase(passphraseOptions),
    )
  }, [mode, options, passphraseOptions])

  const bits =
    mode === 'password' ? passwordEntropyBits(options) : passphraseEntropy(passphraseOptions)
  const tier = entropyTier(bits)

  /** Never allow every character set to be switched off. */
  function updateOptions(patch: Partial<GeneratorOptions>) {
    setOptions((previous) => {
      const next = { ...previous, ...patch }
      const enabled = [next.uppercase, next.lowercase, next.numbers, next.symbols].filter(
        Boolean,
      ).length
      return enabled === 0 ? previous : next
    })
  }

  function regenerate() {
    setSecret(
      mode === 'password'
        ? generatePassword(options)
        : generatePassphrase(passphraseOptions),
    )
  }

  const copyLabel = clipboard.copyFailed
    ? 'Copy unavailable — select the text instead'
    : clipboard.secondsLeft !== null
      ? `Copied · clears in ${clipboard.secondsLeft}s`
      : clipboard.clearResult === 'kept'
        ? 'Copied · left your newer clipboard content alone'
        : clipboard.clearResult === 'cleared'
          ? 'Copied · clipboard cleared'
          : 'Copy'

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <Card title="Settings">
        <div className="space-y-5">
          <Segmented label="Generator mode" value={mode} options={MODES} onChange={setMode} />

          {mode === 'password' ? (
            <>
              <Slider
                id={ids.length}
                label="Length"
                value={options.length}
                min={MIN_LENGTH}
                max={MAX_LENGTH}
                suffix="characters"
                hint="Longer is stronger. 20+ characters is a good default for a single password."
                onChange={(length) => updateOptions({ length })}
              />
              <div className="space-y-3">
                <Toggle
                  label="Uppercase (A–Z)"
                  checked={options.uppercase}
                  onChange={(uppercase) => updateOptions({ uppercase })}
                />
                <Toggle
                  label="Lowercase (a–z)"
                  checked={options.lowercase}
                  onChange={(lowercase) => updateOptions({ lowercase })}
                />
                <Toggle
                  label="Numbers (0–9)"
                  checked={options.numbers}
                  onChange={(numbers) => updateOptions({ numbers })}
                />
                <Toggle
                  label="Symbols (!@#$…)"
                  checked={options.symbols}
                  onChange={(symbols) => updateOptions({ symbols })}
                />
                <Toggle
                  label="Exclude look-alikes"
                  description="Drops 0 O 1 l I so you can read it off a screen"
                  checked={options.excludeLookAlikes}
                  onChange={(excludeLookAlikes) => updateOptions({ excludeLookAlikes })}
                />
              </div>
            </>
          ) : (
            <>
              <Slider
                id={ids.words}
                label="Words"
                value={passphraseOptions.wordCount}
                min={MIN_WORDS}
                max={MAX_WORDS}
                suffix="words"
                hint={`Drawn from a built-in list of ${WORD_LIST_SIZE} common words.`}
                onChange={(wordCount) => setPassphraseOptions((p) => ({ ...p, wordCount }))}
              />
              <div>
                <label
                  htmlFor={ids.separator}
                  className="text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Separator
                </label>
                <input
                  id={ids.separator}
                  type="text"
                  maxLength={3}
                  value={passphraseOptions.separator}
                  onChange={(event) =>
                    setPassphraseOptions((p) => ({
                      ...p,
                      separator: event.target.value,
                    }))
                  }
                  className="mt-2 w-24 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
                />
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  A space or a dash both work; longer separators add no real entropy.
                </p>
              </div>
            </>
          )}
        </div>
      </Card>

      <Card title="Result">
        <div className="space-y-4">
          <output
            aria-live="polite"
            className="block w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-lg leading-relaxed break-all text-slate-900 select-all dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            {revealed ? secret : '•'.repeat(secret.length)}
          </output>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void clipboard.copy(secret)}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
            >
              {copyLabel}
            </button>
            <button
              type="button"
              onClick={regenerate}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Regenerate
            </button>
            <button
              type="button"
              aria-pressed={revealed}
              onClick={() => setRevealed((value) => !value)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {revealed ? 'Hide' : 'Show'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-4 py-3 dark:bg-slate-950/60">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Entropy
              </p>
              <p className="font-mono text-lg text-slate-900 dark:text-slate-100">
                {formatBits(bits)}
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${TIER_STYLES[tier] ?? ''}`}
            >
              {tier}
            </span>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Generated with <code className="font-mono">crypto.getRandomValues()</code> in this tab.
            Nothing is sent anywhere and nothing is saved — reloading the page throws this value
            away.
          </p>
        </div>
      </Card>
    </div>
  )
}
