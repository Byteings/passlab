import { useEffect, useState } from 'react'
import CheckTab from './components/CheckTab'
import GenerateTab from './components/GenerateTab'
import { TabBar, type TabDef } from './components/Tabs'

const TABS: readonly TabDef[] = [
  { id: 'generate', label: 'Generate' },
  { id: 'check', label: 'Check' },
  { id: 'hash', label: 'Hash' },
]

/**
 * Dark mode follows the OS by default and is only remembered for this page
 * view. Nothing is written to storage, in line with the app's "store nothing"
 * promise.
 */
function useDarkMode() {
  const [dark, setDark] = useState(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
  )

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  return [dark, setDark] as const
}

function ComingSoon({ heading }: { heading: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
      {heading} is wired up next.
    </div>
  )
}

export default function App() {
  const [active, setActive] = useState('generate')
  const [dark, setDark] = useDarkMode()

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
        <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Pass<span className="text-emerald-600 dark:text-emerald-400">Lab</span>
            </h1>
            <p className="mt-1 max-w-xl text-sm text-slate-600 dark:text-slate-300">
              Generate, inspect and understand strong passwords. Everything runs in your browser —
              no server, no accounts, nothing stored.
            </p>
          </div>
          <button
            type="button"
            aria-pressed={dark}
            onClick={() => setDark(!dark)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {dark ? 'Light mode' : 'Dark mode'}
          </button>
        </header>

        <TabBar tabs={TABS} active={active} onChange={setActive} />

        <main className="mt-5">
          <div
            role="tabpanel"
            id="panel-generate"
            aria-labelledby="tab-generate"
            hidden={active !== 'generate'}
          >
            <GenerateTab />
          </div>
          <div
            role="tabpanel"
            id="panel-check"
            aria-labelledby="tab-check"
            hidden={active !== 'check'}
          >
            <CheckTab />
          </div>
          <div
            role="tabpanel"
            id="panel-hash"
            aria-labelledby="tab-hash"
            hidden={active !== 'hash'}
          >
            <ComingSoon heading="The hashing lab" />
          </div>
        </main>

        <footer className="mt-10 border-t border-slate-200 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          Cryptographically random values come from the Web Crypto API. This app never asks you for
          an existing password unless you paste one into the checker, and it does not transmit it.
        </footer>
      </div>
    </div>
  )
}
