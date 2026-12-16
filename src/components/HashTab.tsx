import { useId, useState } from 'react'
import { Card, Slider } from './ui'
import { formatMilliseconds } from '../lib/format'
import {
  ARGON2_MAX_ITERATIONS,
  ARGON2_MAX_MEMORY,
  ARGON2_MIN_ITERATIONS,
  ARGON2_MIN_MEMORY,
  BCRYPT_MAX_COST,
  BCRYPT_MIN_COST,
  DEFAULT_ARGON2_ITERATIONS,
  DEFAULT_ARGON2_MEMORY,
  DEFAULT_BCRYPT_COST,
  hashArgon2id,
  hashBcrypt,
  hashSha256,
  type HashResult,
} from '../lib/hash'

type Algorithm = 'sha256' | 'bcrypt' | 'argon2id'

function Output({
  id,
  result,
}: {
  id: string
  result: HashResult
}) {
  return (
    <dl className="mt-3 space-y-3 text-sm" aria-live="polite">
      <div>
        <dt className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Salt</dt>
        <dd className="mt-1 break-all font-mono text-xs text-slate-700 dark:text-slate-200">
          {result.salt === '' ? 'none - that is the problem with this one' : result.salt}
        </dd>
      </div>
      <div>
        <dt className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
          {id === 'bcrypt' ? 'Encoded hash (cost and salt included)' : 'Digest'}
        </dt>
        <dd className="mt-1 break-all rounded-lg bg-slate-100 p-2 font-mono text-xs text-slate-800 dark:bg-slate-950 dark:text-slate-100">
          {result.value}
        </dd>
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <dt className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Time</dt>
        <dd className="font-mono text-sm tabular-nums text-slate-700 dark:text-slate-200">
          {formatMilliseconds(result.milliseconds)}
        </dd>
      </div>
    </dl>
  )
}

export default function HashTab() {
  const ids = {
    input: useId(),
    bcryptCost: useId(),
    argonMemory: useId(),
    argonIterations: useId(),
  }

  const [password, setPassword] = useState('hunter2')
  const [results, setResults] = useState<Partial<Record<Algorithm, HashResult>>>({})
  const [busy, setBusy] = useState<Algorithm | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [bcryptCost, setBcryptCost] = useState(DEFAULT_BCRYPT_COST)
  const [argonMemory, setArgonMemory] = useState(DEFAULT_ARGON2_MEMORY)
  const [argonIterations, setArgonIterations] = useState(DEFAULT_ARGON2_ITERATIONS)

  async function run(algorithm: Algorithm) {
    setBusy(algorithm)
    setError(null)
    try {
      const result =
        algorithm === 'sha256'
          ? await hashSha256(password)
          : algorithm === 'bcrypt'
            ? await hashBcrypt(password, bcryptCost)
            : await hashArgon2id(password, {
                memorySize: argonMemory,
                iterations: argonIterations,
              })
      setResults((previous) => ({ ...previous, [algorithm]: result }))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Hashing failed')
    } finally {
      setBusy(null)
    }
  }

  const hashButton = (algorithm: Algorithm, label: string) => (
    <button
      type="button"
      disabled={busy !== null}
      onClick={() => void run(algorithm)}
      className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
    >
      {busy === algorithm ? 'Hashing...' : label}
    </button>
  )

  return (
    <div className="space-y-4">
      <Card
        title="What we are hashing"
        description="Use a throwaway value here. The point of this tab is to compare speed, not to store anything - nothing leaves the page."
      >
        <label
          htmlFor={ids.input}
          className="block text-sm font-medium text-slate-700 dark:text-slate-200"
        >
          Password to hash
        </label>
        <textarea
          id={ids.input}
          rows={2}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className="mt-2 w-full resize-y rounded-lg border border-slate-300 bg-white p-2 font-mono text-sm text-slate-900 outline-none focus-visible:border-emerald-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        />
        {error && (
          <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </Card>

      <Card
        title="SHA-256 - fast, unsalted, wrong for passwords"
        description="General-purpose digest. Identical passwords give identical output, and a GPU tries billions per second, so leaked hashes are matched against precomputed tables almost instantly."
      >
        {hashButton('sha256', 'Hash with SHA-256')}
        {results.sha256 && <Output id="sha256" result={results.sha256} />}
      </Card>

      <Card
        title="bcrypt - deliberately slow, salted"
        description="Cost is logarithmic: each step doubles the work, so 12 is 256 times slower than 4. The cost and salt are stored inside the output string so a verifier knows how to reproduce it."
      >
        <div className="space-y-4">
          <Slider
            id={ids.bcryptCost}
            label="Cost factor"
            value={bcryptCost}
            min={BCRYPT_MIN_COST}
            max={BCRYPT_MAX_COST}
            hint={`${2 ** bcryptCost} rounds. Real deployments use 10-14; anything below 10 is fitted for this browser.`}
            onChange={setBcryptCost}
          />
          {hashButton('bcrypt', 'Hash with bcrypt')}
          {results.bcrypt && <Output id="bcrypt" result={results.bcrypt} />}
        </div>
      </Card>

      <Card
        title="Argon2id - memory-hard, the current default"
        description="RFC 9106's recommendation for new systems. It trades memory as well as time, so an attacker cannot simply buy more parallel cores; each guess has to hold that much RAM."
      >
        <div className="space-y-4">
          <Slider
            id={ids.argonMemory}
            label="Memory"
            value={argonMemory / 1024}
            min={ARGON2_MIN_MEMORY / 1024}
            max={ARGON2_MAX_MEMORY / 1024}
            suffix="MB"
            hint="Memory in mebibytes. 64 MB is a common server-side baseline and is already uncomfortable to attack at scale."
            onChange={(megabytes) => setArgonMemory(megabytes * 1024)}
          />
          <Slider
            id={ids.argonIterations}
            label="Iterations"
            value={argonIterations}
            min={ARGON2_MIN_ITERATIONS}
            max={ARGON2_MAX_ITERATIONS}
            hint="How many passes over that memory. More passes cost you linear time and cost an attacker the same."
            onChange={setArgonIterations}
          />
          {hashButton('argon2id', 'Hash with Argon2id')}
          {results.argon2id && <Output id="argon2id" result={results.argon2id} />}
        </div>
      </Card>

      <Card title="Why the timings differ">
        <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
          <li>
            <span className="font-medium text-slate-800 dark:text-slate-100">SHA-256</span> is designed
            for throughput. That is a feature for file integrity and a defect for passwords: a
            leaked digest can be attacked offline at billions of guesses per second, and without a
            salt the attacker can attack every user at once.
          </li>
          <li>
            <span className="font-medium text-slate-800 dark:text-slate-100">bcrypt</span> makes each
            guess cost real time, and the salt makes each user's hash unique so tables cannot be
            reused. Its weakness is that the cost is CPU-only and capped, which is why memory-hard
            functions replaced it for new work.
          </li>
          <li>
            <span className="font-medium text-slate-800 dark:text-slate-100">Argon2id</span> makes each
            guess require a large chunk of memory, which parallel hardware cannot dodge cheaply. That
            is what turns a one-second login into an infeasible attack.
          </li>
          <li>
            The times above were measured in your browser, single-threaded. A server or a purpose-built
            attacker machine will be faster - which is exactly why the target is "slow enough to hurt",
            tuned to the hardware you actually run on.
          </li>
        </ul>
      </Card>
    </div>
  )
}
