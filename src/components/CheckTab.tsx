import { useDeferredValue, useId, useMemo, useState } from 'react'
import { Card } from './ui'
import { formatCompact } from '../lib/format'
import {
  analysePassword,
  SCORE_LABELS,
  SCORE_STYLES,
  type StrengthAnalysis,
} from '../lib/strength'

function ScoreMeter({ analysis }: { analysis: StrengthAnalysis }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
          {SCORE_LABELS[analysis.score]}
        </p>
        <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
          {formatCompact(analysis.guesses)} guesses
        </p>
      </div>
      <div className="mt-2 flex gap-1" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((step) => (
          <span
            key={step}
            className={`h-2 flex-1 rounded-full ${
              step <= analysis.score ? SCORE_STYLES[analysis.score] : 'bg-slate-200 dark:bg-slate-800'
            }`}
          />
        ))}
      </div>
      <p className="sr-only" role="status">
        Strength score {analysis.score} of 4: {SCORE_LABELS[analysis.score]}
      </p>
    </div>
  )
}

function CrackTimeTable({ analysis }: { analysis: StrengthAnalysis }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Estimated time to crack this password in three attack scenarios</caption>
        <thead>
          <tr className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <th scope="col" className="pb-2 pr-4 font-medium">
              Scenario
            </th>
            <th scope="col" className="pb-2 font-medium">
              Time to crack
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {analysis.crackTimes.map((scenario) => (
            <tr key={scenario.id}>
              <th scope="row" className="py-2 pr-4 align-top font-normal">
                <span className="block text-slate-700 dark:text-slate-200">{scenario.label}</span>
                <span className="block text-xs text-slate-500 dark:text-slate-400">
                  {scenario.detail}
                </span>
              </th>
              <td className="whitespace-nowrap py-2 align-top font-mono text-slate-900 tabular-nums dark:text-slate-100">
                {scenario.display}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Feedback({ analysis }: { analysis: StrengthAnalysis }) {
  const items = [
    ...(analysis.warning ? [{ kind: 'warning' as const, text: analysis.warning }] : []),
    ...analysis.suggestions.map((text) => ({ kind: 'suggestion' as const, text })),
  ]

  if (items.length === 0) {
    return (
      <p className="text-sm text-emerald-700 dark:text-emerald-400">
        Nothing obvious to complain about. Keep it unique to this site and store it in a manager.
      </p>
    )
  }

  return (
    <ul className="space-y-1.5 text-sm">
      {items.map((item) => (
        <li
          key={item.text}
          className={
            item.kind === 'warning'
              ? 'text-amber-700 dark:text-amber-400'
              : 'text-slate-600 dark:text-slate-300'
          }
        >
          {item.text}
        </li>
      ))}
    </ul>
  )
}

function Patterns({ analysis }: { analysis: StrengthAnalysis }) {
  const interesting = analysis.patterns.filter((entry) => entry.pattern !== 'bruteforce')
  if (interesting.length === 0) {
    return (
      <p className="text-sm text-slate-600 dark:text-slate-300">
        No dictionary words, keyboard runs or dates were recognised, so zxcvbn had to fall back to
        brute force.
      </p>
    )
  }

  return (
    <ul className="flex flex-wrap gap-1.5">
      {interesting.map((entry, index) => (
        <li
          key={`${entry.pattern}-${entry.token}-${index}`}
          className="rounded-md border border-slate-200 px-2 py-1 font-mono text-xs text-slate-700 dark:border-slate-700 dark:text-slate-200"
        >
          <span className="text-slate-400 dark:text-slate-500">{entry.pattern}</span>{' '}
          {entry.token.length > 24 ? `${entry.token.slice(0, 24)}â€¦` : entry.token}
        </li>
      ))}
    </ul>
  )
}

export default function CheckTab() {
  const [password, setPassword] = useState('')
  const [revealed, setRevealed] = useState(false)
  const inputId = useId()

  // Typing stays snappy even for long inputs: the analysis runs against a
  // deferred copy of the value rather than blocking each keystroke.
  const deferred = useDeferredValue(password)
  const analysis = useMemo(() => analysePassword(deferred), [deferred])

  return (
    <div className="space-y-4">
      <Card
        title="Test a password"
        description="Everything happens in this browser tab. Nothing is sent anywhere, hashed or stored, so a password typed here cannot leak â€” but a password manager is still the right home for it."
      >
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-slate-700 dark:text-slate-200"
        >
          Password to analyse
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id={inputId}
            type={revealed ? 'text' : 'password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Type or paste a password"
            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          <button
            type="button"
            onClick={() => setRevealed((value) => !value)}
            aria-pressed={revealed}
            className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {revealed ? 'Hide' : 'Show'}
          </button>
        </div>

        <div className="mt-4 min-h-[3.5rem]">
          {analysis ? (
            <ScoreMeter analysis={analysis} />
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Start typing to see the score. Above about 100 bits of entropy an offline GPU attack
              stops being practical.
            </p>
          )}
        </div>
      </Card>

      {analysis && (
        <>
          <Card title="How long would it take?">
            <CrackTimeTable analysis={analysis} />
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card title="What zxcvbn noticed">
              <Patterns analysis={analysis} />
            </Card>
            <Card title="Feedback">
              <Feedback analysis={analysis} />
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
