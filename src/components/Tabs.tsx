import { useRef } from 'react'
import type { KeyboardEvent } from 'react'

export type TabDef = { id: string; label: string }

/**
 * Accessible tab list: roving tabindex plus the arrow/Home/End keys the WAI-ARIA
 * tabs pattern requires, so the whole panel is reachable from the keyboard.
 */
export function TabBar({
  tabs,
  active,
  onChange,
}: {
  tabs: readonly TabDef[]
  active: string
  onChange: (id: string) => void
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  function focusTab(index: number) {
    const tab = tabs[index]
    if (!tab) return
    onChange(tab.id)
    refs.current[index]?.focus()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const current = tabs.findIndex((tab) => tab.id === active)
    const last = tabs.length - 1
    let next = -1

    if (event.key === 'ArrowRight') next = current === last ? 0 : current + 1
    else if (event.key === 'ArrowLeft') next = current === 0 ? last : current - 1
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = last

    if (next < 0) return
    event.preventDefault()
    focusTab(next)
  }

  return (
    <div
      role="tablist"
      aria-label="PassLab sections"
      onKeyDown={handleKeyDown}
      className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80"
    >
      {tabs.map((tab, index) => {
        const selected = tab.id === active
        return (
          <button
            key={tab.id}
            ref={(element) => {
              refs.current[index] = element
            }}
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={`panel-${tab.id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={`flex-1 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              selected
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}
