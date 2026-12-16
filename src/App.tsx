import { lazy, Suspense, useEffect, useState } from 'react'
import GenerateTab from './components/GenerateTab'
import { TabBar, type TabDef } from './components/Tabs'

/**
 * The checker pulls in zxcvbn's dictionaries and the hashing tab pulls in a
 * WASM binary - together more than the rest of the app. Loading them on demand
 * keeps the first paint small for anyone who only wants a password.
 */
const CheckTab = lazy(() => import('./components/CheckTab'))
const HashTab = lazy(() => import('./components/HashTab'))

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

function PanelLoading() {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
      Loading...
    </div>
  )
}

export default function App() {
  const [active, setActive] = useState('generate')
  const [dark, setDark] = useDarkMode()

  // A tab's content is mounted the first time it is opened and stays mounted, so
  // the deferred chunk loads once and your input survives switching away.
  const [mounted, setMounted] = useState<readonly string[]>(['generate'])

  useEffect(() => {
    setMounted((previous) => (previous.includes(active) ? previous : [...previous, active]))
  }, [active])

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
            {mounted.includes('check') && (
              <Suspense fallback={<PanelLoading />}>
                <CheckTab />
              </Suspense>
            )}
          </div>
          <div
            role="tabpanel"
            id="panel-hash"
            aria-labelledby="tab-hash"
            hidden={active !== 'hash'}
          >
            {mounted.includes('hash') && (
              <Suspense fallback={<PanelLoading />}>
                <HashTab />
              </Suspense>
            )}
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
