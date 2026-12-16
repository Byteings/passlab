import { zxcvbn, zxcvbnOptions, type MatchExtended, type Score } from '@zxcvbn-ts/core'
import * as common from '@zxcvbn-ts/language-common'
import * as en from '@zxcvbn-ts/language-en'
import { formatDuration } from './format'

/**
 * zxcvbn scores a password by estimating how many guesses an attacker needs and
 * simulating four attack speeds. The dictionaries are bundled, so analysis never
 * touches the network.
 */
zxcvbnOptions.setOptions({
  dictionary: { ...common.dictionary, ...en.dictionary },
  graphs: common.adjacencyGraphs,
  translations: en.translations,
})

export interface CrackScenario {
  id: string
  label: string
  detail: string
  seconds: number
  display: string
}

export interface DetectedPattern {
  pattern: string
  token: string
}

export interface StrengthAnalysis {
  score: Score
  guesses: number
  guessesLog10: number
  crackTimes: CrackScenario[]
  warning: string | null
  suggestions: string[]
  patterns: DetectedPattern[]
  /** Longest single weak stretch highlighted by zxcvbn, if any. */
  weakestPattern: DetectedPattern | null
}

export const SCORE_LABELS: Record<Score, string> = {
  0: 'Very weak',
  1: 'Weak',
  2: 'Fair',
  3: 'Strong',
  4: 'Very strong',
}

/** Tailwind classes per score, kept next to the labels so they stay in sync. */
export const SCORE_STYLES: Record<Score, string> = {
  0: 'bg-red-500',
  1: 'bg-orange-500',
  2: 'bg-amber-400',
  3: 'bg-emerald-500',
  4: 'bg-emerald-600',
}

function toPattern(match: MatchExtended): DetectedPattern {
  return { pattern: match.pattern, token: match.token }
}

/**
 * Returns `null` for an empty password so the UI can show an idle state instead
 * of a misleading "very weak" verdict on nothing.
 */
export function analysePassword(password: string): StrengthAnalysis | null {
  if (password.length === 0) return null

  const result = zxcvbn(password)

  const patterns = result.sequence.map(toPattern)
  const interesting = patterns.filter((entry) => entry.pattern !== 'bruteforce')
  const weakestPattern =
    interesting.length === 0
      ? null
      : interesting.reduce((longest, entry) =>
          entry.token.length > longest.token.length ? entry : longest,
        )

  const crackTimes: CrackScenario[] = [
    {
      id: 'online-throttled',
      label: 'Online attack, throttled',
      detail: '100 guesses per hour, the rate a sane login endpoint enforces',
      seconds: result.crackTimesSeconds.onlineThrottling100PerHour,
      display: '',
    },
    {
      id: 'offline-fast',
      label: 'Offline attack, fast hash',
      detail: '10 billion guesses per second, a GPU cracking SHA-256 or NTLM',
      seconds: result.crackTimesSeconds.offlineFastHashing1e10PerSecond,
      display: '',
    },
    {
      id: 'offline-slow',
      label: 'Offline attack, slow hash',
      detail: '10,000 guesses per second, a GPU cracking bcrypt or Argon2id',
      seconds: result.crackTimesSeconds.offlineSlowHashing1e4PerSecond,
      display: '',
    },
  ].map((scenario) => ({ ...scenario, display: formatDuration(scenario.seconds) }))

  return {
    score: result.score,
    guesses: result.guesses,
    guessesLog10: result.guessesLog10,
    crackTimes,
    warning: result.feedback.warning,
    suggestions: result.feedback.suggestions,
    patterns,
    weakestPattern,
  }
}
